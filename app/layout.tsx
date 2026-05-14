import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { ClientLayout } from "@/components/client-layout";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  title: {
    default: "ASEAN Marketplace — Cross-Border Trade Platform",
    template: "%s | ASEAN Marketplace",
  },
  description: "Multi-country marketplace for Southeast Asia — trade with blockchain verification and local payment methods.",
  keywords: ["ASEAN", "marketplace", "e-commerce", "Southeast Asia", "blockchain", "PromptPay"],
  openGraph: {
    title: "ASEAN Marketplace",
    description: "Cross-border trade platform for Southeast Asia",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#2D6A4F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ClientLayout>
          <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
            <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
              <Link
                href="/"
                className="flex items-center gap-2 text-sm font-semibold tracking-tight transition-colors hover:opacity-80"
              >
                <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                </div>
                ASEAN Market
              </Link>
              <nav className="flex items-center gap-1 text-sm text-muted-foreground">
                <Link href="/checkout" className="px-3 py-1.5 rounded-md hover:bg-accent hover:text-foreground transition-colors">
                  Checkout
                </Link>
                <Link href="/orders" className="px-3 py-1.5 rounded-md hover:bg-accent hover:text-foreground transition-colors">
                  Orders
                </Link>
                <Link href="/login" className="px-3 py-1.5 rounded-md hover:bg-accent hover:text-foreground transition-colors">
                  Sign in
                </Link>
                <LanguageSwitcher />
                <ThemeToggle />
              </nav>
            </div>
          </header>
          <main className="flex flex-1 flex-col">{children}</main>
          <footer className="border-t border-border/50 py-6 text-center text-xs text-muted-foreground">
            <p>© 2025 ASEAN Marketplace — 10 countries, one platform</p>
          </footer>
        </ClientLayout>
      </body>
    </html>
  );
}
