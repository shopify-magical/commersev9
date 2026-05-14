'use client'

import { useState, Suspense } from 'react'
import useSWR from 'swr'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { useAuth, getAuthHeaders } from '@/hooks/use-auth'
import {
  Globe, FileText, Download, RefreshCw, Copy, CheckCircle,
  ExternalLink, Search, Code
} from 'lucide-react'
import { SitemapEntry } from '@/lib/sitemap/types'

const fetcher = (url: string) => fetch(url).then(r => r.json())
const textFetcher = (url: string) => fetch(url).then(r => r.text())

export default function SitemapPage() {
  const { user } = useAuth()
  const [copied, setCopied] = useState(false)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'table' | 'xml'>('table')

  const { data, error, isLoading, mutate } = useSWR('/api/sitemap?format=json', fetcher, {
    dedupingInterval: 5000,
    focusThrottleInterval: 30000,
  })
  const { data: xmlData } = useSWR('/api/sitemap', textFetcher, {
    dedupingInterval: 5000,
  })

  const routes: SitemapEntry[] = data?.routes || []
  const xml: string = xmlData || ''

  const filtered = routes.filter(r =>
    r.loc.toLowerCase().includes(search.toLowerCase())
  )

  const handleCopy = async () => {
    await navigator.clipboard.writeText(xml)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'https://aseanmarketplace.com'

return (
     <Suspense fallback={<div className="flex items-center justify-center py-12"><Spinner className="size-6" /></div>}>
     <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Sitemap Generator</h1>
          <p className="text-sm text-muted-foreground">Dynamic XML sitemap for search engines</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant={view === 'table' ? 'default' : 'outline'} size="sm" onClick={() => setView('table')}>
            <Globe className="size-4 mr-1" /> Routes
          </Button>
          <Button variant={view === 'xml' ? 'default' : 'outline'} size="sm" onClick={() => setView('xml')}>
            <Code className="size-4 mr-1" /> XML
          </Button>
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <CheckCircle className="size-4 mr-1" /> : <Copy className="size-4 mr-1" />}
            {copied ? 'Copied' : 'Copy XML'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            <RefreshCw className="size-4 mr-1" /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Routes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{routes.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">XML Size</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{(new Blob([xml]).size / 1024).toFixed(1)} KB</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Base URL</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-mono truncate">{baseUrl}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sitemap URL</CardTitle>
          </CardHeader>
          <CardContent>
            <a href="/sitemap.xml" target="_blank" className="text-sm text-primary hover:underline flex items-center gap-1">
              /sitemap.xml <ExternalLink className="size-3" />
            </a>
          </CardContent>
        </Card>
      </div>

      {view === 'table' ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Route Map</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <input
                  className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm"
                  placeholder="Search routes..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-8 w-full" />)}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground text-xs">
                      <th className="px-4 py-3 font-medium">Route</th>
                      <th className="px-4 py-3 font-medium">Priority</th>
                      <th className="px-4 py-3 font-medium">Change Freq</th>
                      <th className="px-4 py-3 font-medium">Last Modified</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <tr key={r.loc} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-2.5 font-mono text-xs">{r.loc}</td>
                        <td className="px-4 py-2.5">
                          <Badge variant={r.priority && r.priority >= 0.8 ? 'default' : 'secondary'} className="text-[10px]">
                            {r.priority?.toFixed(1) || '0.5'}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-xs">{r.changefreq || 'monthly'}</td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">{r.lastmod || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">XML Output</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="rounded-lg bg-muted p-4 text-xs overflow-x-auto max-h-96 overflow-y-auto">
              {xml || 'Loading...'}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
     </Suspense>
   )
}
