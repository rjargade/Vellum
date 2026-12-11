import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { SmoothScrollProvider } from "@/components/smooth-scroll-provider";
import { MotionConfigProvider } from "@/components/motion-config-provider";
import { PwaRegister } from "@/components/pwa-register";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vellum — Personal Expense Ledger",
  description:
    "Editorial clay & smoked-glass personal expense ledger for India with direct Excel synchronization and bill scanning.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Vellum",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EFECE6" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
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
    <html
      lang="en"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans min-h-screen bg-background text-foreground antialiased selection:bg-primary/20">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange={false}
        >
          <MotionConfigProvider>
            <SmoothScrollProvider>
              {/* Dark mode subtle ambient radial glows behind frosted glass panels */}
              <div className="vellum-dark-ambient" aria-hidden="true">
                <div className="vellum-glow-orange" />
                <div className="vellum-glow-zinc" />
              </div>

              <div className="relative z-10 flex min-h-screen flex-col">
                <PwaRegister />
                {children}
              </div>
            </SmoothScrollProvider>
          </MotionConfigProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
