import { NextRequest, NextResponse } from 'next/server'
import { generateSitemapXml, generateRobotsTxt, collectAllRoutes } from '@/lib/sitemap/generator'
import { SitemapEntry } from '@/lib/sitemap/types'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://aseanmarketplace.com'

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get('format') || 'xml'

  if (format === 'json') {
    const routes = collectAllRoutes(BASE_URL)
    const resp = NextResponse.json({ success: true, count: routes.length, routes })
    resp.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
    return resp
  }

  const routes = collectAllRoutes(BASE_URL)
  const xml = generateSitemapXml(routes, BASE_URL)
  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
