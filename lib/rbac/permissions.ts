export type Role = 'admin' | 'manager' | 'operator'

export interface Permission {
  action: string
  resource: string
  description: string
}

export const PERMISSIONS: Record<Role, Permission[]> = {
  admin: [
    { action: '*', resource: '*', description: 'Full system access' },
  ],
  manager: [
    { action: 'read', resource: 'engines', description: 'View engines' },
    { action: 'create', resource: 'engines', description: 'Create engines' },
    { action: 'update', resource: 'engines', description: 'Update engines' },
    { action: 'deploy', resource: 'engines', description: 'Deploy engines' },
    { action: 'read', resource: 'analytics', description: 'View analytics' },
    { action: 'read', resource: 'sitemap', description: 'View sitemap' },
    { action: 'update', resource: 'sitemap', description: 'Update sitemap' },
    { action: 'read', resource: 'users', description: 'View users' },
  ],
  operator: [
    { action: 'read', resource: 'engines', description: 'View engines' },
    { action: 'read', resource: 'analytics', description: 'View analytics' },
  ],
}

export function hasPermission(role: Role, action: string, resource: string): boolean {
  if (role === 'admin') return true
  const perms = PERMISSIONS[role]
  return perms.some(p => (p.action === '*' || p.action === action) && (p.resource === '*' || p.resource === resource))
}

export function can(role: Role | undefined): (action: string, resource: string) => boolean {
  return (action: string, resource: string) => role ? hasPermission(role, action, resource) : false
}
