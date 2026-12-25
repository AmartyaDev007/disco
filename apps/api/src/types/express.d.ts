import { type Sessions } from '../db/schema.ts';

declare global {
  namespace Express {
    interface Request {
      session: Sessions;
    }
  }
}
