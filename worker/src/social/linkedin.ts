import { SocialAdapter, PostContent, PostResult, getPlatformConfig } from './index'

const LINKEDIN_API = 'https://api.linkedin.com/v2'

export class LinkedInAdapter implements SocialAdapter {
  readonly platform = 'linkedin'
  readonly name = 'LinkedIn'
  readonly icon = '💼'

  async isConfigured(env: any): Promise<boolean> {
    const config = await getPlatformConfig(env, this.platform)
    return !!(config?.accessToken && config?.personId)
  }

  async post(content: PostContent, env: any): Promise<PostResult> {
    try {
      const config = await getPlatformConfig(env, this.platform)
      if (!config?.accessToken || !config?.personId) {
        return { platform: this.platform, success: false, error: 'LinkedIn not configured. Call POST /api/social/configure with {platform:"linkedin", accessToken, personId}' }
      }

      const { accessToken, personId } = config
      const author = `urn:li:person:${personId}`

      // Build article/commentary
      let commentary = content.text
      if (content.tags?.length) commentary += `\n\n${content.tags.map(t => `#${t.replace(/\s+/g, '')}`).join(' ')}`

      const body: any = {
        author,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text: commentary },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
      }

      // If link provided, use article share
      if (content.link) {
        body.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory = 'ARTICLE'
        body.specificContent['com.linkedin.ugc.ShareContent'].media = [{
          status: 'READY',
          originalUrl: content.link,
        }]
      }

      const res = await fetch(`${LINKEDIN_API}/ugcPosts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: JSON.stringify(body),
      })
      const data: any = await res.json()

      // LinkedIn returns the post ID in the Location header
      const location = res.headers.get('x-restli-id') || res.headers.get('location') || ''
      const postId = location.split(':').pop() || data.id || ''
      if (postId) {
        return { platform: this.platform, success: true, postId, postUrl: `https://linkedin.com/feed/update/${location}` }
      }
      return { platform: this.platform, success: false, error: data.message || JSON.stringify(data) }
    } catch (e: any) {
      return { platform: this.platform, success: false, error: e.message }
    }
  }
}
