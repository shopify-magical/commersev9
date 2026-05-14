import type { Context, MiddlewareHandler } from 'hono'

export interface GeoData {
  country?: string
  countryName?: string
  city?: string
  continent?: string
  region?: string
  regionCode?: string
  latitude?: string
  longitude?: string
  timezone?: string
  postalCode?: string
  asn?: number
  colo?: string
}

export function getGeoData(_c: Context): GeoData {
  return {
    country: 'TH',
    countryName: 'Thailand',
    city: 'Bangkok',
    continent: 'AS',
    region: 'Bangkok',
    latitude: '13.7563',
    longitude: '100.5018',
    timezone: 'Asia/Bangkok',
  }
}

export function geoMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    await next()
    const geo = getGeoData(c)
    if (geo.country) c.header('X-Geo-Country', geo.country)
    if (geo.city) c.header('X-Geo-City', geo.city)
    if (geo.continent) c.header('X-Geo-Continent', geo.continent)
  }
}

export function isASEANCountry(country?: string): boolean {
  if (!country) return false
  const asean = ['TH', 'ID', 'MY', 'SG', 'VN', 'PH', 'MM', 'KH', 'LA', 'BN']
  return asean.includes(country.toUpperCase())
}

export const ASEAN_COUNTRIES = [
  { code: 'TH', name: 'Thailand', currency: 'THB', lang: 'th' },
  { code: 'ID', name: 'Indonesia', currency: 'IDR', lang: 'id' },
  { code: 'MY', name: 'Malaysia', currency: 'MYR', lang: 'ms' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', lang: 'en' },
  { code: 'VN', name: 'Vietnam', currency: 'VND', lang: 'vi' },
  { code: 'PH', name: 'Philippines', currency: 'PHP', lang: 'en' },
  { code: 'MM', name: 'Myanmar', currency: 'MMK', lang: 'my' },
  { code: 'KH', name: 'Cambodia', currency: 'KHR', lang: 'km' },
  { code: 'LA', name: 'Laos', currency: 'LAK', lang: 'lo' },
  { code: 'BN', name: 'Brunei', currency: 'BND', lang: 'ms' },
]
