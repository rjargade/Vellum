"use client";

import * as React from "react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartWrapper } from "@/components/ui/chart-wrapper";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Receipt,
  Sparkles,
  Layers,
  Palette,
  Eye,
} from "lucide-react";

const sampleChartData = [
  { day: "Mon", expense: 1200, income: 0 },
  { day: "Tue", expense: 850, income: 5000 },
  { day: "Wed", expense: 2400, income: 0 },
  { day: "Thu", expense: 1100, income: 0 },
  { day: "Fri", expense: 3200, income: 15000 },
  { day: "Sat", expense: 1900, income: 0 },
  { day: "Sun", expense: 750, income: 0 },
];

export default function DesignPreviewPage() {
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState("₹ 4,500.00");

  return (
    <div className="container max-w-5xl py-10 space-y-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-border/40">
        <div>
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="p-2 rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="w-5 h-5" />
            </span>
            <span className="text-sm font-semibold tracking-wider uppercase text-muted-foreground">
              Design System Showcase
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            SpendWise Design Language
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 max-w-2xl">
            Light: Glassmorphism with airy blur and diffuse shadows. Dark:
            Claymorphism with puffy 3D clay elevation, inset pressed states, and
            curated pastel accents.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
        </div>
      </div>

      {/* Semantic Palette Tokens */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-bold">Semantic Financial Tokens</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4 border-l-4 border-l-semantic-expense">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Expense
              </span>
              <ArrowDownLeft className="w-4 h-4 text-semantic-expense" />
            </div>
            <p className="text-2xl font-bold mt-2 text-semantic-expense">
              -₹ 12,450
            </p>
            <Badge variant="expense" className="mt-2">
              Expense Variant
            </Badge>
          </Card>

          <Card className="p-4 border-l-4 border-l-semantic-income">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Income
              </span>
              <ArrowUpRight className="w-4 h-4 text-semantic-income" />
            </div>
            <p className="text-2xl font-bold mt-2 text-semantic-income">
              +₹ 85,000
            </p>
            <Badge variant="income" className="mt-2">
              Income Variant
            </Badge>
          </Card>

          <Card className="p-4 border-l-4 border-l-semantic-lent">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Lent (Owed to me)
              </span>
              <HandCoins className="w-4 h-4 text-semantic-lent" />
            </div>
            <p className="text-2xl font-bold mt-2 text-semantic-lent">
              ₹ 3,500
            </p>
            <Badge variant="lent" className="mt-2">
              Lent Variant
            </Badge>
          </Card>

          <Card className="p-4 border-l-4 border-l-semantic-borrowed">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Borrowed (I owe)
              </span>
              <Receipt className="w-4 h-4 text-semantic-borrowed" />
            </div>
            <p className="text-2xl font-bold mt-2 text-semantic-borrowed">
              ₹ 1,200
            </p>
            <Badge variant="borrowed" className="mt-2">
              Borrowed Variant
            </Badge>
          </Card>
        </div>
      </section>

      {/* Button Variations */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Interactive Buttons (Depress on Click)</h2>
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="default">Primary Action</Button>
            <Button variant="secondary">Secondary Clay</Button>
            <Button variant="outline">Outlined Glass</Button>
            <Button variant="ghost">Ghost State</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="expense">Expense Button</Button>
            <Button variant="income">Income Button</Button>
            <Button variant="lent">Lent Button</Button>
            <Button variant="borrowed">Borrowed Button</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-border/40">
            <Button size="sm">Small (h-9)</Button>
            <Button size="default">Default (h-11)</Button>
            <Button size="lg">Large (h-13)</Button>
            <Button size="icon" aria-label="Quick Action">
              <Sparkles className="w-5 h-5" />
            </Button>
            <Button disabled>Disabled State</Button>
          </div>
        </Card>
      </section>

      {/* Inputs and Recessed Form Controls */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Recessed Form Controls (Clay Pressed In)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 space-y-3">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Amount Input (Numeric Paise)
            </label>
            <Input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="0.00"
              className="text-lg font-bold"
            />
            <p className="text-xs text-muted-foreground">
              Visual inset shadow mimics pressed clay surface.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Account Select
            </label>
            <Select defaultValue="bank">
              <option value="bank">HDFC Salary Bank Account</option>
              <option value="cash">Cash in Wallet</option>
              <option value="upi">ICICI UPI</option>
            </Select>
            <p className="text-xs text-muted-foreground">
              Custom arrow with smooth focus rings.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Interactive Dialog / Sheet
            </label>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => setSheetOpen(true)}
            >
              <Eye className="w-4 h-4 mr-2" />
              Open Preview Sheet
            </Button>
            <p className="text-xs text-muted-foreground">
              Bottom-sheet on mobile, centered modal on desktop.
            </p>
          </Card>
        </div>
      </section>

      {/* Tabs & Pill Navigation */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Pill Tabs & Skeletons</h2>
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All Items</TabsTrigger>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
            <TabsTrigger value="ledger">People Ledger</TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base">Loaded Transaction State</h3>
                <Badge variant="outline">Verified</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Transactions are displayed with date grouping, categorized badges,
                and crisp Indian Rupee typography.
              </p>
            </Card>
          </TabsContent>

          <TabsContent value="expenses">
            <Card className="p-6 space-y-3">
              <h3 className="font-semibold text-base">Loading Skeleton State</h3>
              <div className="space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-10 w-full" />
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="income">
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">Income records view</p>
            </Card>
          </TabsContent>

          <TabsContent value="ledger">
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">
                People ledger shows net who-owes-whom balances.
              </p>
            </Card>
          </TabsContent>
        </Tabs>
      </section>

      {/* Themed Charts Wrapper */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Themed Recharts Wrapper</h2>
        <Card className="p-6">
          <CardHeader className="p-0 pb-4">
            <CardTitle>Daily Expense Breakdown</CardTitle>
            <CardDescription>
              Colors automatically adapt between light glass and dark claymorphism
            </CardDescription>
          </CardHeader>
          <ChartWrapper height={260}>
            {(colors) => (
              <BarChart data={sampleChartData}>
                <XAxis
                  dataKey="day"
                  stroke={colors.textColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={colors.textColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: colors.tooltipBg,
                    borderColor: colors.tooltipBorder,
                    borderRadius: "16px",
                    color: colors.isDark ? "#fff" : "#111",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
                  }}
                  formatter={(val: number) => [`₹${val}`, "Expense"]}
                />
                <Bar
                  dataKey="expense"
                  fill={colors.expense}
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            )}
          </ChartWrapper>
        </Card>
      </section>

      {/* Modal / Sheet Preview */}
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Design Sheet Preview"
        description="Puffy clay and glassmorphism modal component with mobile sheet behavior."
      >
        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground">
            This sheet serves as the foundation for the Floating &ldquo;+&rdquo; Quick Add,
            bill scanner, and transaction editing dialogs.
          </p>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Example Note
            </label>
            <Input placeholder="Enter transaction note..." defaultValue="Dinner with teammates" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setSheetOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setSheetOpen(false)}>
              Save &amp; Continue
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
