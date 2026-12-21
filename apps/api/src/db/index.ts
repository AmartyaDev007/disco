import { Pool } from 'pg';
import { defineRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DB_URL not found');
}

export const pool = new Pool({
  connectionString: databaseUrl,
});

export const db = drizzle({
  client: pool,
  relations: defineRelations(schema),
});
