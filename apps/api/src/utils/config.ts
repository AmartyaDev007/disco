import dotenv from 'dotenv';
dotenv.config();

const dbUrl =
  process.env.NODE_ENV === 'test'
    ? process.env.TEST_DATABASE_URL
    : process.env.DATABASE_URL;

if (!dbUrl) {
  throw new Error('DB_URL is undefined');
}
export const DB_URL = dbUrl;
