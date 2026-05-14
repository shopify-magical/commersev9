'use client'

import { LanguageProvider } from '@/contexts/language-context'
import { ThemeProvider } from '@/contexts/theme-context'
import { Toaster } from '@/components/ui/sonner'
import { ErrorBoundary } from '@/components/error-boundary'
import dynamic from 'next/dynamic'

const MicroCyclopsChat = dynamic(
  () => import("@/components/micro-cyclops-chat").then(m => m.MicroCyclopsChat),
  { ssr: false, loading: () => null }
)

const SalesAiChat = dynamic(
  () => import("@/components/sales-ai-chat").then(m => m.SalesAiChat),
  { ssr: false, loading: () => null }
)

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
        <MicroCyclopsChat />
        <SalesAiChat />
        <Toaster />
      </LanguageProvider>
    </ThemeProvider>
  )
}
