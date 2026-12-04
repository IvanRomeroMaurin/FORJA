import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { generateUuidV7 } from '@forja/domain';

export const users = pgTable(
  'users',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'chk_users_email_normalized',
      sql`${table.email} = lower(btrim(${table.email})) AND char_length(${table.email}) > 0`,
    ),
    check('chk_users_password_hash_not_empty', sql`char_length(${table.passwordHash}) > 0`),
  ],
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id')
      .notNull()
      .$defaultFn(() => generateUuidV7()),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    replacedByTokenId: uuid('replaced_by_token_id').references(
      (): AnyPgColumn => refreshTokens.id,
      { onDelete: 'set null' },
    ),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('refresh_tokens_family_id_idx').on(table.familyId),
    index('refresh_tokens_user_id_idx').on(table.userId),
    index('refresh_tokens_expires_at_idx').on(table.expiresAt),
    check('chk_refresh_tokens_hash_length', sql`char_length(${table.tokenHash}) = 64`),
    check('chk_refresh_tokens_expires_after_created', sql`${table.expiresAt} > ${table.createdAt}`),
    check(
      'chk_refresh_tokens_not_self_replaced',
      sql`${table.replacedByTokenId} IS NULL OR ${table.replacedByTokenId} <> ${table.id}`,
    ),
    check(
      'chk_refresh_tokens_replaced_requires_revoked',
      sql`${table.replacedByTokenId} IS NULL OR ${table.revokedAt} IS NOT NULL`,
    ),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type RefreshTokenRow = typeof refreshTokens.$inferSelect;
export type NewRefreshTokenRow = typeof refreshTokens.$inferInsert;
