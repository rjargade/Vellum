import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { PwaRegister } from "@/components/pwa-register";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SpendWise — Privacy-First Expense Tracker for India",
  description:
    "Track daily expenses, split balances, scan bills & UPI receipts, and sync seamlessly to your personal Google Sheet with complete privacy.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SpendWise",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#1B1D2A" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={poppins.variable}>
      <body className="font-sans min-h-screen bg-background text-foreground antialiased selection:bg-primary/20">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          {/* Glassmorphism ambient gradient background & floating blobs for Light mode */}
          <div className="light-backdrop-blobs" aria-hidden="true">
            <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-gradient-to-tr from-sky-200/50 to-indigo-200/50 blur-3xl animate-blob-float" />
            <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-gradient-to-bl from-pink-200/45 to-purple-200/40 blur-3xl animate-blob-float [animation-delay:4s]" />
            <div className="absolute -bottom-32 left-1/4 w-[32rem] h-[32rem] rounded-full bg-gradient-to-tr from-emerald-100/40 to-blue-200/35 blur-3xl animate-blob-float [animation-delay:8s]" />
          </div>

          <div className="relative z-10 flex min-h-screen flex-col">
            <PwaRegister />
            {children}
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
