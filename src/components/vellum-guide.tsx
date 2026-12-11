"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileSpreadsheet,
  Landmark,
  Wallet,
  PieChart,
  HelpCircle,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TourStep {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  icon: React.ComponentType<{ className?: string }>;
  actionLabel?: string;
  actionType?: "setup" | "excel" | "quickadd" | "reports" | "dashboard";
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "balances",
    title: "1. Set Starting Balances",
    subtitle: "Start from zero, set what you have",
    body: "Enter your current Bank Balance (shared across UPI, Card & Bank Transfers) and your Cash in Hand separately. Every payment received adds back to your balance.",
    icon: Landmark,
    actionLabel: "Open Balance Setup",
    actionType: "setup",
  },
  {
    id: "excel",
    title: "2. Link Your Excel (.xlsx)",
    subtitle: "Stored safely on your computer",
    body: "Before logging your first transaction, create a new Vellum_Ledger.xlsx file or attach an existing workbook. Every edit, delete, and balance updates that Excel file automatically.",
    icon: FileSpreadsheet,
    actionLabel: "Open Excel Hub",
    actionType: "excel",
  },
  {
    id: "cash",
    title: "3. Bank vs Cash Separation",
    subtitle: "Clean separation for pocket cash",
    body: "UPI, Card, and Bank expenses deduct from your Bank Balance. Cash expenses stay in their own Cash Wallet card on the dashboard so your bank math stays exact.",
    icon: Wallet,
    actionLabel: "Log an Entry",
    actionType: "quickadd",
  },
  {
    id: "reports",
    title: "4. Visual Reports & Restore",
    subtitle: "Bar Graph, Pie Chart & backups",
    body: "Check Reports anytime for your Daily Cash Flow Bar Graph and Category Pie Chart. Cleared your browser? Just re-attach your .xlsx file and I'll restore your ledger.",
    icon: PieChart,
    actionLabel: "Open Reports",
    actionType: "reports",
  },
];

interface QuickQuestion {
  id: string;
  question: string;
  answer: string;
  tip: string;
}

const QUICK_QUESTIONS: QuickQuestion[] = [
  {
    id: "bank-pool",
    question: "How do UPI, Card & Bank Transfer work?",
    answer:
      "All three pull from the same Bank & Digital Balance you entered during setup—just pick UPI, Card, or Bank Transfer when logging.",
    tip: "Need to top up? Tap '+ Add Money / Received' right under your balance!",
  },
  {
    id: "cash-separate",
    question: "Why is Cash kept in a different section?",
    answer:
      "Pocket cash doesn't leave your bank account. Keeping Cash Wallet & Cash Expenses in its own card ensures your bank balance stays accurate.",
    tip: "Use '+ Cash Expense' or '+ Add Cash' inside the Cash Wallet card.",
  },
  {
    id: "clear-data",
    question: "What if my browser data gets cleared?",
    answer:
      "Your .xlsx workbook on disk keeps your transactions, dates, payment modes, custom categories, and opening balances. Re-attaching it restores the UI.",
    tip: "Chrome, Edge, and Brave support direct .xlsx file linking on PC.",
  },
  {
    id: "splits",
    question: "How do I track money lent or borrowed?",
    answer:
      "In the entry drawer, pick Lent, Borrowed, Repaid In, or Repaid Out and type the person's name. Your Who Owes Whom rail tracks net balances per person.",
    tip: "Tap 'Settle' on any person card to pre-fill a repayment.",
  },
];

interface VellumGuideProps {
  defaultGreeting?: boolean;
}

export function VellumGuide({ defaultGreeting = false }: VellumGuideProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"tour" | "qa">("tour");
  const [stepIdx, setStepIdx] = React.useState(0);
  const [selectedQaId, setSelectedQaId] = React.useState<string>(QUICK_QUESTIONS[0].id);
  const [showGreeting, setShowGreeting] = React.useState(defaultGreeting);

  React.useEffect(() => {
    const onOpenGuide = () => {
      setShowGreeting(false);
      setIsOpen(true);
    };
    window.addEventListener("vellum-open-guide", onOpenGuide);
    return () => window.removeEventListener("vellum-open-guide", onOpenGuide);
  }, []);

  const currentStep = TOUR_STEPS[stepIdx];
  const activeQa =
    QUICK_QUESTIONS.find((q) => q.id === selectedQaId) || QUICK_QUESTIONS[0];
  const isOnDashboard = pathname === "/dashboard";

  const triggerStepAction = (actionType?: TourStep["actionType"]) => {
    if (!actionType) return;
    if (actionType === "excel") {
      window.dispatchEvent(new Event("vellum-open-excel-hub"));
      setIsOpen(false);
      return;
    }
    if (actionType === "setup") {
      if (isOnDashboard) {
        window.dispatchEvent(new Event("vellum-open-setup"));
        setIsOpen(false);
      }
      return;
    }
    if (actionType === "quickadd") {
      if (isOnDashboard) {
        window.dispatchEvent(new Event("vellum-open-quickadd"));
        setIsOpen(false);
      }
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 flex flex-col items-end gap-3 pointer-events-none">
      {/* Interactive Popover Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            role="dialog"
            aria-label="Pip interactive Vellum guide"
            className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[360px] vellum-surface rounded-3xl p-5 space-y-4 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-11 h-11 rounded-2xl overflow-hidden vellum-pill shrink-0">
                  <Image
                    src="/images/pip-guide.jpg"
                    alt="Pip, your Vellum ledger guide"
                    fill
                    sizes="44px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-serif text-xl text-foreground leading-none">
                      Pip
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F97316]/15 text-[#C2410C] dark:text-[#FB923C]">
                      Ledger Guide
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 truncate">
                    Ask me anything or walk through Vellum
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Pip guide"
                className="p-1.5 rounded-xl vellum-pill text-muted-foreground hover:text-foreground shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl vellum-inset-track">
              <button
                type="button"
                onClick={() => setMode("tour")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-medium transition-colors",
                  mode === "tour"
                    ? "vellum-cta font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Quick Tour</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("qa")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-medium transition-colors",
                  mode === "qa"
                    ? "vellum-cta font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Ask Pip</span>
              </button>
            </div>

            {mode === "tour" ? (
              <div className="space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.16 }}
                    className="vellum-inset-track rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl vellum-pill flex items-center justify-center text-status-warning shrink-0">
                        <currentStep.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-foreground">
                          {currentStep.title}
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          {currentStep.subtitle}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-foreground/90 leading-relaxed">
                      {currentStep.body}
                    </p>

                    {currentStep.actionLabel && (
                      <div className="pt-1">
                        {currentStep.actionType === "reports" ? (
                          <Link
                            href="/reports"
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground dark:text-primary hover:underline"
                          >
                            <span>{currentStep.actionLabel}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        ) : currentStep.actionType === "setup" ||
                          currentStep.actionType === "quickadd" ? (
                          isOnDashboard ? (
                            <button
                              type="button"
                              onClick={() => triggerStepAction(currentStep.actionType)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground dark:text-primary hover:underline"
                            >
                              <span>{currentStep.actionLabel}</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <Link
                              href="/dashboard"
                              onClick={() => setIsOpen(false)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground dark:text-primary hover:underline"
                            >
                              <span>Go to Ledger</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </Link>
                          )
                        ) : currentStep.actionType === "excel" && pathname !== "/" ? (
                          <button
                            type="button"
                            onClick={() => triggerStepAction("excel")}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground dark:text-primary hover:underline"
                          >
                            <span>{currentStep.actionLabel}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <Link
                            href="/dashboard"
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground dark:text-primary hover:underline"
                          >
                            <span>Launch Vellum Ledger</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Step Navigation */}
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={stepIdx === 0}
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="h-8 px-2.5 text-xs"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 mr-0.5" />
                    Prev
                  </Button>

                  <div className="flex items-center gap-1.5">
                    {TOUR_STEPS.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Step ${idx + 1}`}
                        onClick={() => setStepIdx(idx)}
                        className={cn(
                          "h-2 rounded-full transition-all",
                          idx === stepIdx
                            ? "w-5 bg-[#1C1B19] dark:bg-[#F97316]"
                            : "w-2 bg-black/15 dark:bg-white/20"
                        )}
                      />
                    ))}
                  </div>

                  {stepIdx < TOUR_STEPS.length - 1 ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setStepIdx((i) => Math.min(TOUR_STEPS.length - 1, i + 1))
                      }
                      className="h-8 px-3 text-xs"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                    </Button>
                  ) : (
                    <Link href="/dashboard" onClick={() => setIsOpen(false)}>
                      <Button size="sm" className="h-8 px-3 text-xs">
                        Done
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((q) => {
                    const active = q.id === selectedQaId;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setSelectedQaId(q.id)}
                        className={cn(
                          "text-left px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors",
                          active
                            ? "vellum-cta font-semibold"
                            : "vellum-pill text-foreground hover:opacity-90"
                        )}
                      >
                        {q.question}
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeQa.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="vellum-inset-track rounded-2xl p-3.5 space-y-2"
                  >
                    <p className="text-xs text-foreground leading-relaxed">
                      {activeQa.answer}
                    </p>
                    <p className="text-[11px] text-status-warning font-medium flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{activeQa.tip}</span>
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Greeting Bubble + Floating Pip Medallion */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        <AnimatePresence>
          {showGreeting && !isOpen && (
            <motion.div
              initial={{ opacity: 0, x: 8, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 8, scale: 0.95 }}
              className="vellum-surface rounded-2xl pl-3.5 pr-2 py-2 flex items-center gap-2 shadow-lg max-w-[230px]"
            >
              <button
                type="button"
                onClick={() => {
                  setShowGreeting(false);
                  setIsOpen(true);
                }}
                className="text-left text-xs text-foreground"
              >
                Hi, I&apos;m <strong className="font-semibold">Pip</strong>! Need a quick tour?
              </button>
              <button
                type="button"
                aria-label="Dismiss Pip greeting"
                onClick={() => setShowGreeting(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          whileHover={{ y: -3, scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          onClick={() => {
            setShowGreeting(false);
            setIsOpen((prev) => !prev);
          }}
          aria-label="Open Pip, your interactive Vellum guide"
          title="Ask Pip — Interactive Guide"
          className="relative group flex items-center gap-2 p-1.5 pr-3.5 rounded-full vellum-surface shadow-xl"
        >
          <span className="relative w-11 h-11 rounded-full overflow-hidden ring-2 ring-[#F97316]/60 shrink-0">
            <Image
              src="/images/pip-guide.jpg"
              alt="Pip the Vellum Fox Guide"
              fill
              sizes="44px"
              className="object-cover object-top"
            />
          </span>
          <span className="text-left hidden sm:block">
            <span className="block text-xs font-semibold text-foreground leading-tight">
              Ask Pip
            </span>
            <span className="block text-[10px] text-muted-foreground leading-tight">
              Guide
            </span>
          </span>
          <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
        </motion.button>
      </div>
    </div>
  );
}
