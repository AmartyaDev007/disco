import { DB_URL } from '../utils/config.js';
import { Pool } from 'pg';
import { defineRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

export const pool = new Pool({
  connectionString: DB_URL,
});

export const db = drizzle({
  client: pool,
  relations: defineRelations(schema),
});
