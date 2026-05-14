export type ChangeFreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'

export interface SitemapEntry {
  loc: string
  lastmod?: string
  changefreq?: ChangeFreq
  priority?: number
  images?: string[]
  alternateLinks?: { hreflang: string; href: string }[]
}

export interface SitemapConfig {
  baseUrl: string
  defaultPriority: number
  defaultChangeFreq: ChangeFreq
  excludePaths: string[]
  dynamicModules: DynamicModule[]
}

export interface DynamicModule {
  name: string
  basePath: string
  entries: () => Promise<SitemapEntry[]>
  changefreq?: ChangeFreq
  priority?: number
}

export interface SitemapIndex {
  sitemaps: { loc: string; lastmod: string }[]
}
