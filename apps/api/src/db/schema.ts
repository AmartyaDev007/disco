import { snakeCase, integer, text, timestamp } from 'drizzle-orm/pg-core';

export const messages = snakeCase.table('messages', {
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  message: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
