import { Hono } from 'hono'
import { registerAdapter, getAdapter, getAllAdapters, getPlatformConfig, setPlatformConfig, deletePlatformConfig, FacebookAdapter, TwitterAdapter, LinkedInAdapter } from './index'
import type { PostContent } from './index'

// Register built-in adapters
registerAdapter(new FacebookAdapter())
registerAdapter(new TwitterAdapter())
registerAdapter(new LinkedInAdapter())

type Env = { Bindings: { MEMORY_KV: KVNamespace } }

const app = new Hono<Env>()

// ── List available / configured platforms ──
app.get('/', async c => {
  const adapters = getAllAdapters()
  const platforms = await Promise.all(adapters.map(async a => ({
    id: a.platform,
    name: a.name,
    icon: a.icon,
    configured: await a.isConfigured(c.env),
  })))
  return c.json({ success: true, platforms })
})

// ── Post to one or all platforms ──
app.post('/post', async c => {
  try {
    const body = await c.req.json() as any
    if (!body.text) return c.json({ error: 'Missing text' }, 400)

    const content: PostContent = {
      text: body.text,
      mediaUrls: body.mediaUrls || [],
      link: body.link,
      tags: body.tags,
    }

    // Determine target platforms
    let targets = body.platforms
    if (!targets || targets.length === 0) {
      // Post to all configured platforms
      targets = getAllAdapters()
        .filter(a => a.isConfigured(c.env))
        .map(a => a.platform)
    }

    if (targets.length === 0) {
      return c.json({ error: 'No platforms configured. Configure at least one via POST /api/social/configure', available: getAllAdapters().map(a => a.platform) }, 400)
    }

    const results = await Promise.all(
      targets.map(async (platform: string) => {
        const adapter = getAdapter(platform)
        if (!adapter) return { platform, success: false, error: `Unknown platform: ${platform}` }
        return adapter.post(content, c.env)
      })
    )

    const allOk = results.every(r => r.success)
    return c.json({
      success: allOk,
      results,
      summary: `${results.filter(r => r.success).length}/${results.length} posted`,
    }, allOk ? 200 : 207)
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// ── Configure a platform ──
app.post('/configure', async c => {
  try {
    const body = await c.req.json() as any
    if (!body.platform) return c.json({ error: 'Missing platform' }, 400)

    const adapter = getAdapter(body.platform)
    if (!adapter) {
      return c.json({ error: `Unknown platform. Available: ${getAllAdapters().map(a => a.platform).join(', ')}` }, 400)
    }

    // Platform-specific config validation
    const config: any = {}
    switch (body.platform) {
      case 'facebook':
        if (!body.pageId || !body.accessToken) return c.json({ error: 'Facebook requires pageId and accessToken' }, 400)
        config.pageId = body.pageId
        config.accessToken = body.accessToken
        break
      case 'twitter':
        if (!body.bearerToken) return c.json({ error: 'Twitter requires bearerToken (or apiKey + apiKeySecret for OAuth)' }, 400)
        config.bearerToken = body.bearerToken
        if (body.apiKey) config.apiKey = body.apiKey
        if (body.apiKeySecret) config.apiKeySecret = body.apiKeySecret
        if (body.oauthToken) config.oauthToken = body.oauthToken
        if (body.oauthTokenSecret) config.oauthTokenSecret = body.oauthTokenSecret
        break
      case 'linkedin':
        if (!body.accessToken || !body.personId) return c.json({ error: 'LinkedIn requires accessToken and personId' }, 400)
        config.accessToken = body.accessToken
        config.personId = body.personId
        break
      default:
        config.body = body
    }

    await setPlatformConfig(c.env, body.platform, config)
    return c.json({ success: true, platform: body.platform, name: adapter.name, configured: true })
  } catch (e: any) {
    return c.json({ error: e.message }, 500)
  }
})

// ── Remove platform config ──
app.delete('/platform/:id', async c => {
  const platform = c.req.param('id')
  await deletePlatformConfig(c.env, platform)
  return c.json({ success: true, platform, configured: false })
})

// ── Check platform config status ──
app.get('/platform/:id', async c => {
  const platform = c.req.param('id')
  const adapter = getAdapter(platform)
  if (!adapter) return c.json({ error: `Unknown platform: ${platform}` }, 404)
  const configured = await adapter.isConfigured(c.env)
  const config = await getPlatformConfig(c.env, platform)
  return c.json({
    success: true,
    platform: adapter.platform,
    name: adapter.name,
    icon: adapter.icon,
    configured,
    // Return config without sensitive fields
    config: config ? Object.fromEntries(
      Object.entries(config).filter(([k]) => !k.toLowerCase().includes('token') && !k.toLowerCase().includes('secret') && !k.toLowerCase().includes('key'))
    ) : null,
  })
})

export default app
