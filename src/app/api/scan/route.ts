import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { eq, and, isNull, gte } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import { rateLimitScan } from "@/lib/rate-limit";
import { verifyImageMagicBytes } from "@/lib/magic-bytes";
import { getEnv } from "@/lib/env";
import { toPaise, fromPaise } from "@/lib/finance";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const scanResultSchema = z.object({
  doc_type: z.enum([
    "receipt",
    "restaurant_bill",
    "price_tag",
    "upi_screenshot",
  ]),
  merchant: z.string().nullable().optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  items: z
    .array(
      z.object({
        name: z.string(),
        qty: z.number().nullable().optional(),
        price: z.number().nullable().optional(),
      })
    )
    .default([]),
  subtotal: z.number().nullable().optional(),
  tax: z.number().nullable().optional(),
  total: z.number().nullable().optional(),
  currency: z.string().default("INR"),
  suggested_category: z.string().nullable().optional(),
  confidence: z.enum(["high", "medium", "low"]).default("medium"),
});

export type ScanResult = z.infer<typeof scanResultSchema>;

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  // 1. Stricter Rate Limiting: 20 scans per day per user
  const rateCheck = rateLimitScan(user.id);
  if (!rateCheck.allowed) {
    const hoursRemaining = Math.ceil(rateCheck.resetMs / (60 * 60 * 1000));
    return apiError(
      `Daily bill scan limit reached (20/day). Please try again in ~${hoursRemaining} hours or log manually.`,
      429
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return apiError("No image file provided", 400);
    }

    if (file.size > MAX_FILE_SIZE) {
      return apiError("File size exceeds 5 MB limit. Please resize and try again.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 2. Verify magic bytes
    const magicCheck = verifyImageMagicBytes(buffer);
    if (!magicCheck.valid || !magicCheck.mimeType) {
      return apiError(
        "Invalid image format. Only authentic JPEG, PNG, and WebP files are accepted.",
        400
      );
    }

    const base64Data = buffer.toString("base64");

    // 3. Call Anthropic Claude Messages API
    const env = getEnv();
    const clientProvidedKey = formData.get("apiKey") as string | null;
    const resolvedApiKey = clientProvidedKey || env.ANTHROPIC_API_KEY;

    if (!resolvedApiKey) {
      return apiError(
        "No Anthropic API key found. Please add your Anthropic API Key in Settings to scan receipts, or enter transaction details manually.",
        400
      );
    }

    const anthropic = new Anthropic({
      apiKey: resolvedApiKey,
    });

    const systemPrompt = `You are an expert OCR receipt parsing AI specialized in Indian bills, restaurant slips, price tags, and UPI payment screenshots (Google Pay, PhonePe, Paytm, CRED).
Extract data accurately and return ONLY raw JSON matching this schema, without code fences or extra text:
{
  "doc_type": "receipt" | "restaurant_bill" | "price_tag" | "upi_screenshot",
  "merchant": string | null,
  "date": "YYYY-MM-DD" | null,
  "items": [{"name": string, "qty": number | null, "price": number | null}],
  "subtotal": number | null,
  "tax": number | null,
  "total": number | null,
  "currency": "INR",
  "suggested_category": "Food" | "Travel" | "Shopping" | "Bills" | "Health" | "Entertainment" | "Other" | null,
  "confidence": "high" | "medium" | "low"
}
Rules:
- Return ONLY valid JSON.
- Use null for anything unreadable; NEVER guess or hallucinate amounts.
- Do not confuse CGST, SGST, IGST, GST, service charge, packaging charge, or discount lines with the grand total.
- For UPI screenshots: merchant is the payee name/UPI ID, total is the paid amount, doc_type is "upi_screenshot".
- For price tags (no purchase proof): doc_type is "price_tag", date is null, items empty, total is the tag MRP.`;

    const response = await anthropic.messages.create({
      model: env.ANTHROPIC_MODEL,
      max_tokens: 1500,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: magicCheck.mimeType,
                data: base64Data,
              },
            },
            {
              type: "text",
              text: "Extract financial transaction data from this Indian bill / receipt / screenshot into the JSON format.",
            },
          ],
        },
      ],
    });

    const firstBlock = response.content[0];
    const rawText = firstBlock.type === "text" ? firstBlock.text.trim() : "";

    // 4. Strip markdown code fences if present
    const cleanedText = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/, "")
      .replace(/```$/g, "")
      .trim();

    let parsedJson: any;
    try {
      parsedJson = JSON.parse(cleanedText);
    } catch {
      return apiError(
        "Could not parse receipt structure. Please enter details manually.",
        422
      );
    }

    const validated = scanResultSchema.safeParse(parsedJson);
    if (!validated.success) {
      return apiError("Extraction schema validation failed", 422, validated.error.format());
    }

    const result = validated.data;

    // 5. Run Math Integrity Checks
    const warnings: string[] = [];

    if (result.items.length > 0 && result.subtotal) {
      const itemsSum = result.items.reduce(
        (sum, item) => sum + (item.price || 0),
        0
      );
      if (Math.abs(itemsSum - result.subtotal) > 1.0) {
        warnings.push(
          `Sum of item prices (₹${itemsSum.toFixed(2)}) differs from stated subtotal (₹${result.subtotal.toFixed(2)})`
        );
      }
    }

    if (result.subtotal && result.tax && result.total) {
      const expectedTotal = result.subtotal + result.tax;
      if (Math.abs(expectedTotal - result.total) > 1.0) {
        warnings.push(
          `Subtotal + Tax (₹${expectedTotal.toFixed(2)}) does not match Grand Total (₹${result.total.toFixed(2)})`
        );
      }
    }

    // 6. Detect Likely Duplicates (Same user, same total, within 10 minutes)
    let isLikelyDuplicate = false;
    if (result.total) {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      const totalNumeric = fromPaise(toPaise(result.total));

      try {
        const duplicates = await db
          .select({ id: transactions.id, note: transactions.note })
          .from(transactions)
          .where(
            and(
              eq(transactions.userId, user.id),
              eq(transactions.amount, totalNumeric),
              gte(transactions.createdAt, tenMinutesAgo),
              isNull(transactions.deletedAt)
            )
          )
          .limit(1);

        if (duplicates.length > 0) {
          isLikelyDuplicate = true;
          warnings.push(
            "A transaction with the identical amount was recorded in the last 10 minutes. Please check for accidental duplicate."
          );
        }
      } catch {
        // Skip duplicate check if running in serverless/offline mode without postgres
      }
    }

    return NextResponse.json({
      data: result,
      warnings,
      isLikelyDuplicate,
    });
  } catch (err: any) {
    console.error("[Scan API Error]:", err?.message || err);
    return apiError(
      "Bill scanning failed. Opening manual entry form.",
      500
    );
  }
}
