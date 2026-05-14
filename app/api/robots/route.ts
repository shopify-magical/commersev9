import { NextResponse } from 'next/server'
import { generateRobotsTxt } from '@/lib/sitemap/generator'

export async function GET() {
  const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://aseanmarketplace.com'
  const robots = generateRobotsTxt(BASE_URL)
  return new NextResponse(robots, {
    headers: { 'Content-Type': 'text/plain' },
  })
}
