import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { users } from './users';

export const roles = sqliteTable("roles", {
  id: text("id").primaryKey(), // 'admin' | 'teacher' | 'student' | 'parent'
  name: text("name").notNull(),
  description: text("description"),
});

export const roleCapabilities = sqliteTable('role_capabilities', {
  id: text('id').primaryKey(),
  roleId: text('role_id').notNull().references(() => roles.id, { onDelete: 'cascade' }),
  capability: text('capability').notNull(),
  scopeType: text('scope_type').notNull().default('system'),
  scopeId: text('scope_id'),
  denied: integer('denied', { mode: 'boolean' }).notNull().default(false),
}, (table) => [uniqueIndex('role_capabilities_unique').on(table.roleId, table.capability, table.scopeType, table.scopeId)]);

export const userRoleAssignments = sqliteTable('user_role_assignments', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  roleId: text('role_id').notNull().references(() => roles.id, { onDelete: 'cascade' }),
  scopeType: text('scope_type').notNull().default('system'),
  scopeId: text('scope_id'),
}, (table) => [uniqueIndex('user_role_assignments_unique').on(table.userId, table.roleId, table.scopeType, table.scopeId)]);
