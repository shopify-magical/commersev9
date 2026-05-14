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

export function getGeoData(c: Context): GeoData {
  const cf = c.req.raw.cf as any
  if (!cf) return {}

  return {
    country: cf.country,
    countryName: cf.countryName,
    city: cf.city,
    continent: cf.continent,
    region: cf.region,
    regionCode: cf.regionCode,
    latitude: cf.latitude,
    longitude: cf.longitude,
    timezone: cf.timezone,
    postalCode: cf.postalCode,
    asn: cf.asn,
    colo: cf.colo,
  }
}

export function geoMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    await next()

    // Add geo headers to every response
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
