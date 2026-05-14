// ── Social Platform Adapter Interface ──

export interface PostContent {
  text: string
  mediaUrls?: string[]
  link?: string
  tags?: string[]
}

export interface PostResult {
  platform: string
  success: boolean
  postId?: string
  postUrl?: string
  error?: string
}

export interface PlatformConfig {
  id: string
  name: string
  icon: string
  configured: boolean
}

export interface SocialAdapter {
  readonly platform: string
  readonly name: string
  readonly icon: string
  isConfigured(env: any): Promise<boolean>
  post(content: PostContent, env: any): Promise<PostResult>
}

// ── Registry ──
const adapters = new Map<string, SocialAdapter>()

export function registerAdapter(adapter: SocialAdapter): void {
  adapters.set(adapter.platform, adapter)
}

export function getAdapter(platform: string): SocialAdapter | undefined {
  return adapters.get(platform)
}

export function getAllAdapters(): SocialAdapter[] {
  return Array.from(adapters.values())
}

// ── KV helpers ──
const KV_PREFIX = 'social:config:'

export async function getPlatformConfig(env: any, platformId: string): Promise<any | null> {
  try {
    const raw = await env.MEMORY_KV.get(`${KV_PREFIX}${platformId}`)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export async function setPlatformConfig(env: any, platformId: string, config: any): Promise<void> {
  await env.MEMORY_KV.put(`${KV_PREFIX}${platformId}`, JSON.stringify(config))
}

export async function deletePlatformConfig(env: any, platformId: string): Promise<void> {
  await env.MEMORY_KV.delete(`${KV_PREFIX}${platformId}`)
}

// Export adapters
export { FacebookAdapter } from './facebook'
export { TwitterAdapter } from './twitter'
export { LinkedInAdapter } from './linkedin'
