"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  ShieldCheck,
  FileSpreadsheet,
  Lock,
  Sparkles,
  AlertCircle,
} from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [isLoading, setIsLoading] = React.useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      await signIn("google", { callbackUrl });
    } catch (err) {
      console.error("Sign in error:", err);
      setIsLoading(false);
    }
  };

  return (
    <Card className="p-8 sm:p-10 shadow-2xl space-y-6">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3 shadow-inner">
          <Sparkles className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome to SpendWise
        </h1>
        <p className="text-sm text-muted-foreground">
          Your privacy-first personal expense tracker with direct Google Sheets sync.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-destructive/15 text-destructive text-xs font-medium border border-destructive/20">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {error === "OAuthSignin" || error === "OAuthCallback"
              ? "Authentication failed. Please try signing in again."
              : `Sign in error: ${error}`}
          </span>
        </div>
      )}

      <div className="space-y-4">
        <Button
          className="w-full h-13 text-sm font-semibold rounded-2xl flex items-center justify-center gap-3 shadow-md"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
          ) : (
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>Continue with Google</span>
        </Button>
      </div>

      {/* Privacy & Permissions Transparency */}
      <div className="pt-4 border-t border-border/40 space-y-3">
        <h2 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
          Why Google Sign-In?
        </h2>

        <div className="space-y-2 text-xs text-muted-foreground">
          <div className="flex items-start gap-2.5">
            <FileSpreadsheet className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p>
              <strong className="text-foreground">Drive File Scope Only:</strong> We
              only access Google Sheets created by SpendWise in your own Drive. We cannot see, edit, or delete any of your personal files or photos.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              <strong className="text-foreground">Encrypted Tokens:</strong> Your
              Google refresh token is stored encrypted using AES-256-GCM.
            </p>
          </div>

          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <p>
              <strong className="text-foreground">You Own Your Data:</strong> Export
              or hard-delete your account and transactions anytime in Settings.
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-8">
      {/* Top Header */}
      <header className="flex items-center justify-between max-w-4xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-sm shadow-sm">
            ₹
          </div>
          <span>SpendWise</span>
        </Link>
        <ThemeToggle />
      </header>

      {/* Main Login Card wrapped in Suspense */}
      <main className="max-w-md w-full mx-auto my-auto py-8">
        <Suspense
          fallback={
            <div className="p-8 rounded-3xl bg-muted/40 animate-pulse h-96 w-full" />
          }
        >
          <LoginForm />
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-muted-foreground py-4">
        By signing in, you agree to our{" "}
        <Link href="/terms" className="underline hover:text-foreground">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline hover:text-foreground">
          Privacy Policy
        </Link>
        .
      </footer>
    </div>
  );
}
