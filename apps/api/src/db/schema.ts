import { snakeCase, integer, text, timestamp } from 'drizzle-orm/pg-core';

export const messages = snakeCase.table('messages', {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  message: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const users = snakeCase.table('users', {
  id: integer().generatedAlwaysAsIdentity().primaryKey(),
  // `unique` is case-senitive, normalize usernames in api before inserting usernames.
  username: text().notNull().unique(),
  passwordHash: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export const sessions = snakeCase.table('sessions', {
  id: integer().generatedAlwaysAsIdentity().primaryKey(),
  tokenHash: text().notNull().unique(),
  userId: integer()
    .notNull()
    .references(() => users.id, {
      onDelete: 'cascade',
    }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

export type Sessions = typeof sessions.$inferSelect;
