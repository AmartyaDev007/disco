import { DB_URL } from './src/utils/config.js';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: DB_URL,
  },
  verbose: true,
});
