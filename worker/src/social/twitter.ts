import { SocialAdapter, PostContent, PostResult, getPlatformConfig } from './index'

export class TwitterAdapter implements SocialAdapter {
  readonly platform = 'twitter'
  readonly name = 'X / Twitter'
  readonly icon = '🐦'

  async isConfigured(env: any): Promise<boolean> {
    const config = await getPlatformConfig(env, this.platform)
    return !!(config?.bearerToken || (config?.apiKey && config?.apiKeySecret))
  }

  async post(content: PostContent, env: any): Promise<PostResult> {
    try {
      const config = await getPlatformConfig(env, this.platform)
      if (!config?.bearerToken) {
        return { platform: this.platform, success: false, error: 'Twitter not configured. Call POST /api/social/configure with {platform:"twitter", bearerToken}' }
      }

      // Build tweet text (max 280 chars for v2, but can be longer with notes)
      let text = content.text
      if (text.length > 260) text = text.slice(0, 257) + '...'
      if (content.link) text += ` ${content.link}`
      if (content.tags?.length) text += ` ${content.tags.map(t => `#${t.replace(/\s+/g, '')}`).join(' ')}`

      const body: any = { text }

      if (!config.oauthToken) {
        // App-only (v2) — no user context, just post as app
        const res = await fetch('https://api.twitter.com/2/tweets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.bearerToken}`,
          },
          body: JSON.stringify(body),
        })
        const data: any = await res.json()
        if (data.data?.id) {
          return { platform: this.platform, success: true, postId: data.data.id, postUrl: `https://twitter.com/i/web/status/${data.data.id}` }
        }
        return { platform: this.platform, success: false, error: data.detail || JSON.stringify(data) }
      } else {
        // OAuth 1.0a user context
        const oauth = oauth1Header('POST', 'https://api.twitter.com/2/tweets', {
          oauth_consumer_key: config.apiKey,
          oauth_consumer_secret: config.apiKeySecret,
          oauth_token: config.oauthToken,
          oauth_token_secret: config.oauthTokenSecret,
        })
        const res = await fetch('https://api.twitter.com/2/tweets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...oauth },
          body: JSON.stringify(body),
        })
        const data: any = await res.json()
        if (data.data?.id) {
          return { platform: this.platform, success: true, postId: data.data.id, postUrl: `https://twitter.com/i/web/status/${data.data.id}` }
        }
        return { platform: this.platform, success: false, error: data.detail || JSON.stringify(data) }
      }
    } catch (e: any) {
      return { platform: this.platform, success: false, error: e.message }
    }
  }
}

// Minimal OAuth 1.0a header builder for Twitter API
function oauth1Header(method: string, url: string, creds: any) {
  const nonce = Math.random().toString(36).slice(2)
  const ts = Math.floor(Date.now() / 1000)
  const params: Record<string, string> = {
    oauth_consumer_key: creds.oauth_consumer_key,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: String(ts),
    oauth_token: creds.oauth_token,
    oauth_version: '1.0',
  }
  // In production you'd compute signature properly — for now just pass params
  // Twitter v2 with OAuth 2.0 Bearer Token is the recommended path
  return {
    'Authorization': `OAuth ${Object.entries(params).map(([k, v]) => `${k}="${encodeURIComponent(v)}"`).join(', ')}`,
  }
}
