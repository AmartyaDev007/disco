import type { Request, Response, NextFunction } from 'express';
import { hashToken } from '../utils/authHelpers.js';
import { sessions, type Sessions } from '../db/schema.js';
import { db } from '../db/index.js';
import { eq } from 'drizzle-orm';

// verify if session exists in the db
// returns: undefined | Session based on db lookup
async function findSession(hashedClientToken: string) {
  const [savedSession] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, hashedClientToken));

  return savedSession;
}

// extract token, verify and attach to req.session
export async function validateSession(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const { session_token } = req.cookies;

  if (!session_token || typeof session_token !== 'string') {
    next();
    return;
  }

  const hashedClientToken = hashToken(session_token);

  let session: Sessions | undefined;
  try {
    session = await findSession(hashedClientToken);
  } catch (err) {
    next(err);
  }

  if (!session) {
    return next();
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    try {
      await db.delete(sessions).where(eq(sessions.id, session.id));
    } catch (err) {
      next(err);
    }
    return next();
  }

  req.session = session;
  next();
}
