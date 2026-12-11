"use client";

import * as React from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Eye } from "lucide-react";

export default function DesignPreviewPage() {
  const [sheetOpen, setSheetOpen] = React.useState(false);

  return (
    <div className="container max-w-5xl py-10 space-y-10">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Back to Ledger
          </Link>
          <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-foreground">
            Vellum Design System
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Light: Editorial Claymorphism on warm alabaster (#EFECE6). Dark:
            Smoked Charcoal &amp; Burnt Orange Glassmorphism (#09090B).
          </p>
        </div>
        <ThemeToggle />
      </div>

      {/* Typography */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-foreground">Typography</h2>
        <Card className="p-6 space-y-3">
          <p className="font-serif text-4xl text-foreground">
            Instrument Serif — Editorial Display
          </p>
          <p className="font-sans text-sm text-muted-foreground">
            Plus Jakarta Sans — Crisp UI body, controls, and metadata labels.
          </p>
          <p className="tabular-mono text-2xl font-semibold text-foreground">
            JetBrains Mono — ₹1,23,456.78 · 84.2% · 2026-12-11
          </p>
        </Card>
      </section>

      {/* Semantic Status */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-foreground">
          Semantic Status Tokens
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5 space-y-2">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Safe / Income
            </span>
            <p className="text-2xl font-semibold tabular-mono text-status-safe">
              +₹85,000.00
            </p>
            <div className="h-2.5 rounded-full vellum-inset-track p-[1px]">
              <div className="h-full w-3/5 rounded-full bg-status-safe" />
            </div>
          </Card>

          <Card className="p-5 space-y-2">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Warning (80%+)
            </span>
            <p className="text-2xl font-semibold tabular-mono text-status-warning">
              ₹4,200 / ₹5,000
            </p>
            <div className="h-2.5 rounded-full vellum-inset-track p-[1px]">
              <div className="h-full w-[84%] rounded-full bg-status-warning" />
            </div>
          </Card>

          <Card className="p-5 space-y-2">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Overspend (&gt;100%)
            </span>
            <p className="text-2xl font-semibold tabular-mono text-status-overspend">
              ₹6,150 / ₹5,000
            </p>
            <div className="h-2.5 rounded-full vellum-inset-track p-[1px]">
              <div className="h-full w-full rounded-full bg-status-overspend" />
            </div>
          </Card>
        </div>
      </section>

      {/* Interactive Controls */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-foreground">
          Controls, Pills &amp; Slide-Over Drawer
        </h2>
        <Card className="p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary CTA</Button>
            <Button variant="outline">Secondary Pill</Button>
            <Button variant="ghost">Ghost Action</Button>
            <Badge variant="income">Income</Badge>
            <Badge variant="lent">Warning</Badge>
            <Badge variant="expense">Overspend</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input defaultValue="₹4,500.00" className="tabular-mono" />
            <Select defaultValue="upi">
              <option value="upi">UPI (GPay / PhonePe)</option>
              <option value="bank">Bank Account</option>
            </Select>
            <Button variant="outline" onClick={() => setSheetOpen(true)}>
              <Eye className="w-4 h-4 mr-2" /> Open Slide-Over Drawer
            </Button>
          </div>

          <Tabs defaultValue="all">
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="expenses">Expenses</TabsTrigger>
              <TabsTrigger value="income">Income</TabsTrigger>
            </TabsList>
            <TabsContent value="all">
              <p className="text-xs text-muted-foreground">
                Sliding active pill powered by Framer Motion layoutId.
              </p>
            </TabsContent>
            <TabsContent value="expenses">
              <Skeleton className="h-8 w-48" />
            </TabsContent>
            <TabsContent value="income">
              <p className="text-xs text-muted-foreground">Income filtered view</p>
            </TabsContent>
          </Tabs>
        </Card>
      </section>

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        position="right"
        title="Slide-Over Drawer"
        description="Sculpted editorial clay in light mode, smoked glass in dark mode."
      >
        <div className="space-y-4">
          <Input placeholder="Merchant or note..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSheetOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setSheetOpen(false)}>Save</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
