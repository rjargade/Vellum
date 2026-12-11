import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, or, isNull } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { getSessionUser, apiError, readJsonWithLimit } from "@/lib/api-auth";
import { rateLimitMutations } from "@/lib/rate-limit";

const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(50),
  icon: z.string().trim().min(1, "Icon name is required"),
  color: z.string().regex(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, "Valid hex color is required"),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  try {
    // Return both default categories (userId is null) and user's custom categories
    const userCategories = await db
      .select()
      .from(categories)
      .where(or(isNull(categories.userId), eq(categories.userId, user.id)));

    return NextResponse.json({ categories: userCategories });
  } catch (err) {
    console.error("[Categories GET error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to fetch categories", 500);
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please try again shortly.", 429);
  }

  try {
    const bodyResult = await readJsonWithLimit(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createCategorySchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return apiError("Invalid category data", 400);
    }

    const [created] = await db
      .insert(categories)
      .values({
        userId: user.id,
        name: parsed.data.name,
        icon: parsed.data.icon,
        color: parsed.data.color,
        isDefault: false,
      })
      .returning();

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err) {
    console.error("[Categories POST error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to create category", 500);
  }
}
