"use client";

import * as React from "react";
import { Camera, ImageUp, Sparkles, AlertCircle, X, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { PreFillData } from "./quick-add-sheet";

interface BillScannerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScanComplete: (prefill: PreFillData, warnings?: string[]) => void;
  mode?: "camera" | "upload";
  categories?: Array<{ id: string; name: string }>;
}

export function BillScannerModal({
  open,
  onOpenChange,
  onScanComplete,
  mode = "camera",
  categories = [],
}: BillScannerModalProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isScanning, setIsScanning] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open && fileInputRef.current) {
      setErrorMsg(null);
      setPreviewUrl(null);
      // Trigger file picker
      fileInputRef.current.click();
    }
  }, [open, mode]);

  /**
   * Resizes an image file to max 1500px longest side and compresses to JPEG ~0.8.
   */
  const resizeImage = async (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(img.src);
        let width = img.width;
        let height = img.height;
        const maxSide = 1500;

        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return reject(new Error("Canvas context initialization failed"));
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Image compression failed"));
          },
          "image/jpeg",
          0.8
        );
      };
      img.onerror = () => reject(new Error("Failed to load image"));
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      onOpenChange(false);
      return;
    }

    try {
      setIsScanning(true);
      setErrorMsg(null);
      setPreviewUrl(URL.createObjectURL(file));

      // 1. Client-side resize and compression
      const resizedBlob = await resizeImage(file);

      // 2. If user configured a personal Anthropic API key locally, call Anthropic directly from browser;
      //    otherwise call the authenticated /api/scan endpoint.
      const { localStore } = await import("@/lib/local-store");
      const localKey = localStore.getAnthropicApiKey();

      let json: any;
      if (localKey) {
        const buffer = await resizedBlob.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = "";
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Data = btoa(binary);

        const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": localKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify({
            model: "claude-3-5-sonnet-20241022",
            max_tokens: 1500,
            system:
              'Extract Indian bill/receipt/UPI screenshot data and return ONLY raw JSON: {"doc_type":"receipt"|"restaurant_bill"|"price_tag"|"upi_screenshot","merchant":string|null,"date":"YYYY-MM-DD"|null,"total":number|null,"suggested_category":"Food"|"Travel"|"Shopping"|"Bills"|"Health"|"Entertainment"|"Other"|null}. Never guess amounts.',
            messages: [
              {
                role: "user",
                content: [
                  {
                    type: "image",
                    source: {
                      type: "base64",
                      media_type: "image/jpeg",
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
          }),
        });

        const anthropicJson = await anthropicRes.json();
        if (!anthropicRes.ok) {
          throw new Error(anthropicJson?.error?.message || "Unable to extract receipt details.");
        }
        const rawText = (anthropicJson?.content?.[0]?.text || "")
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/, "")
          .replace(/```$/g, "")
          .trim();
        json = { data: JSON.parse(rawText), warnings: [] };
      } else {
        const formData = new FormData();
        formData.append("file", resizedBlob, "receipt.jpg");

        const res = await fetch("/api/scan", {
          method: "POST",
          body: formData,
        });

        json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Unable to extract receipt details.");
        }
      }

      const extracted = json.data;
      const warnings = json.warnings || [];

      // Match suggested category with user's categories
      let matchedCategoryId: string | undefined;
      if (extracted.suggested_category && categories.length > 0) {
        const found = categories.find(
          (c) =>
            c.name.toLowerCase() ===
            extracted.suggested_category.toLowerCase()
        );
        if (found) matchedCategoryId = found.id;
      }

      const prefill: PreFillData = {
        amount: extracted.total ? String(extracted.total) : undefined,
        type: "expense",
        date: extracted.date || new Date().toISOString().split("T")[0],
        note: extracted.merchant || undefined,
        categoryId: matchedCategoryId,
        source:
          extracted.doc_type === "upi_screenshot" ? "upi_screenshot" : "scan",
      };

      onScanComplete(prefill, warnings);
      onOpenChange(false);
    } catch (err: any) {
      console.error("Scan error:", err);
      setErrorMsg(
        err.message ||
          "Could not read receipt clearly. Opening standard manual entry."
      );
      // Fallback: open manual form after 1.5s
      setTimeout(() => {
        onScanComplete({ source: "scan" }, []);
        onOpenChange(false);
      }, 1800);
    } finally {
      setIsScanning(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
    >
      <Card
        data-lenis-prevent
        className="max-w-sm w-full p-6 text-center space-y-4 relative"
      >
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close scanner"
          className="absolute right-4 top-4 p-1.5 rounded-xl vellum-pill text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture={mode === "camera" ? "environment" : undefined}
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="w-14 h-14 rounded-2xl vellum-pill text-foreground dark:text-primary flex items-center justify-center mx-auto">
          {mode === "camera" ? (
            <Camera className="w-6 h-6" />
          ) : (
            <ImageUp className="w-6 h-6" />
          )}
        </div>

        <div>
          <h2 className="font-serif text-xl text-foreground">
            {isScanning
              ? "Analyzing Receipt..."
              : mode === "camera"
              ? "Scanning with Camera"
              : "Uploading UPI Screenshot"}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {isScanning
              ? "Extracting merchant, items, taxes, and total amount..."
              : "Select a receipt or screenshot to scan."}
          </p>
        </div>

        {isScanning && (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-9 h-9 border-2 border-foreground/20 border-t-foreground dark:border-primary/30 dark:border-t-primary rounded-full animate-spin" />
            <span className="text-xs font-medium text-muted-foreground">
              Running OCR &amp; math checks...
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-status-overspend/10 border border-status-overspend/25 text-status-overspend text-xs font-medium flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </Card>
    </div>
  );
}
