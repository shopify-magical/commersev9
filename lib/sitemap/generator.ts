import { SitemapEntry, SitemapConfig, SitemapIndex, ChangeFreq } from './types'

const STATIC_ROUTES: SitemapEntry[] = [
  { loc: '/', priority: 1.0, changefreq: 'daily' },
  { loc: '/login', priority: 0.3, changefreq: 'monthly' },
  { loc: '/register', priority: 0.3, changefreq: 'monthly' },
  { loc: '/checkout', priority: 0.6, changefreq: 'weekly' },
  { loc: '/payment', priority: 0.6, changefreq: 'weekly' },
  { loc: '/orders', priority: 0.5, changefreq: 'daily' },
  { loc: '/forgot-password', priority: 0.1, changefreq: 'monthly' },
]

const DASHBOARD_ROUTES: SitemapEntry[] = [
  { loc: '/dashboard', priority: 0.7, changefreq: 'daily' },
  { loc: '/dashboard/orders', priority: 0.6, changefreq: 'daily' },
  { loc: '/dashboard/products', priority: 0.6, changefreq: 'daily' },
  { loc: '/dashboard/delivery', priority: 0.6, changefreq: 'daily' },
  { loc: '/dashboard/security', priority: 0.5, changefreq: 'daily' },
  { loc: '/dashboard/agents', priority: 0.5, changefreq: 'daily' },
  { loc: '/dashboard/engines', priority: 0.7, changefreq: 'daily' },
  { loc: '/dashboard/sitemap', priority: 0.4, changefreq: 'weekly' },
]

export function generateSitemapXml(entries: SitemapEntry[], baseUrl: string): string {
  const urls = entries.map(e => {
    const lastmod = e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''
    const changefreq = e.changefreq ? `<changefreq>${e.changefreq}</changefreq>` : ''
    const priority = e.priority ? `<priority>${e.priority.toFixed(1)}</priority>` : ''
    const images = e.images?.map(img => `<image:image><image:loc>${img}</image:loc></image:image>`).join('') || ''
    const alternates = e.alternateLinks?.map(a =>
      `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`
    ).join('') || ''
    return `  <url>\n    <loc>${baseUrl}${e.loc}</loc>\n${lastmod}${changefreq}${priority}${images}${alternates}  </url>`
  }).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n  xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>`
}

export function generateSitemapIndexXml(index: SitemapIndex): string {
  const sitemaps = index.sitemaps.map(s =>
    `  <sitemap>\n    <loc>${s.loc}</loc>\n    <lastmod>${s.lastmod}</lastmod>\n  </sitemap>`
  ).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemaps}\n</sitemapindex>`
}

export function collectAllRoutes(baseUrl: string = 'https://aseanmarketplace.com'): SitemapEntry[] {
  const all = [...STATIC_ROUTES, ...DASHBOARD_ROUTES]
  return all.filter(e => !e.loc.startsWith('/api/'))
}

export function generateRobotsTxt(baseUrl: string): string {
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /dashboard/
Disallow: /_next/

Sitemap: ${baseUrl}/sitemap.xml
`
}
