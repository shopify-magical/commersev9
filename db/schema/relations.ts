import { relations } from 'drizzle-orm'
import { users } from './users'
import { tenants } from './tenants'
import { sessions } from './sessions'
import { passwordResets } from './password-resets'
import { auditLogs } from './audit-logs'

export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
  sessions: many(sessions),
  passwordResets: many(passwordResets),
  auditLogs: many(auditLogs),
}))

export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const passwordResetsRelations = relations(passwordResets, ({ one }) => ({
  user: one(users, { fields: [passwordResets.userId], references: [users.id] }),
}))

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, { fields: [auditLogs.userId], references: [users.id] }),
}))
