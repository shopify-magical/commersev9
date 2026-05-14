import { SocialAdapter, PostContent, PostResult, getPlatformConfig } from './index'

const FB_GRAPH = 'https://graph.facebook.com/v21.0'

export class FacebookAdapter implements SocialAdapter {
  readonly platform = 'facebook'
  readonly name = 'Facebook Page'
  readonly icon = '📘'

  async isConfigured(env: any): Promise<boolean> {
    const config = await getPlatformConfig(env, this.platform)
    return !!(config?.pageId && config?.accessToken)
  }

  async post(content: PostContent, env: any): Promise<PostResult> {
    try {
      const config = await getPlatformConfig(env, this.platform)
      if (!config?.pageId || !config?.accessToken) {
        return { platform: this.platform, success: false, error: 'Facebook not configured. Call POST /api/social/configure with {platform:"facebook", pageId, accessToken}' }
      }

      const { pageId, accessToken } = config

      // Build message — first 63200 chars
      let message = content.text
      if (content.link) message += `\n${content.link}`
      if (content.tags?.length) message += `\n\n${content.tags.map(t => `#${t.replace(/\s+/g, '')}`).join(' ')}`

      const body: any = { message, access_token: accessToken }

      // Upload media first if present
      let mediaIds: string[] = []
      if (content.mediaUrls?.length) {
        for (const url of content.mediaUrls.slice(0, 10)) {
          const mediaRes = await fetch(`${FB_GRAPH}/${pageId}/photos?url=${encodeURIComponent(url)}&published=false&access_token=${accessToken}`, { method: 'POST' })
          const mediaData: any = await mediaRes.json()
          if (mediaData.id) mediaIds.push(mediaData.id)
        }
      }

      if (mediaIds.length > 0) {
        // Multi-media post
        body.attached_media = mediaIds.map(id => ({ media_fbid: id }))
      }

      const res = await fetch(`${FB_GRAPH}/${pageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data: any = await res.json()

      if (data.id) {
        return { platform: this.platform, success: true, postId: data.id, postUrl: `https://facebook.com/${pageId}/posts/${data.id.split('_').pop()}` }
      }
      return { platform: this.platform, success: false, error: data.error?.message || JSON.stringify(data) }
    } catch (e: any) {
      return { platform: this.platform, success: false, error: e.message }
    }
  }
}
