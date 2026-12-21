import '../utils/config.js';
import { db, pool } from './index.js';
import { messages } from './schema.js';

try {
  await db.delete(messages);
  await db
    .insert(messages)
    .values([{ message: 'hi guys' }, { message: 'hello' }]);
  console.log('Seeding Complete!');
} finally {
  await pool.end();
}
