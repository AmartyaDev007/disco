import type { Request, Response, NextFunction } from 'express';
import argon2 from 'argon2';
import { users, sessions } from '../db/schema.js';
import { db } from '../db/index.js';
import { eq } from 'drizzle-orm';
import { generateRandomToken, hashToken } from '../utils/authHelpers.js';
import { newUserContract } from '@disco/contracts';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const body = newUserContract.parse(req.body);
  try {
    // check if the username is already taken
    const [usernameExists] = await db
      .select()
      .from(users)
      .where(eq(users.username, body.username));
    if (usernameExists) {
      res.status(409).json({
        error: 'username already exists',
      });
      return;
    }
    // hash the password
    const passwordHash = await argon2.hash(body.password);

    // add user to persistent storage
    const newUser = { username: body.username, passwordHash };
    const [user] = await db.insert(users).values(newUser).returning();
    if (!user) {
      res.sendStatus(500);
      return;
    }
    // generate a token to send to the client through a http only cookie
    const token = generateRandomToken();
    // TODO: change this name to something more specific

    // hash the generated token to safely store in db
    const hashedToken = hashToken(token);

    const newSession = {
      tokenHash: hashedToken,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };
    await db.insert(sessions).values(newSession);

    // send appropriate data and http code
    res
      .cookie('session_token', token, {
        httpOnly: true,
        secure: false, // TODO: true in production with HTTPS
        sameSite: 'lax',
      })
      .status(201)
      .json({
        id: user.id,
        username: user.username,
      });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  const body = newUserContract.parse(req.body);
  try {
    // verify the user exists
    // verify the password is correct
    const [savedUser] = await db
      .select()
      .from(users)
      .where(eq(users.username, body.username));
    if (!savedUser) {
      res.sendStatus(401);
      return;
    }
    if (await argon2.verify(savedUser?.passwordHash, body.password)) {
      // generate a token
      const token = generateRandomToken();

      // create a session and save it in db
      const generatedTokenHash = hashToken(token);
      const newSession = {
        userId: savedUser.id,
        tokenHash: generatedTokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      await db.insert(sessions).values(newSession);
      res
        .cookie('session_token', token, {
          httpOnly: true,
          secure: false, // TODO: true in production with HTTPS
          sameSite: 'lax',
        })
        .status(200)
        .json({
          id: savedUser.id,
          username: savedUser.username,
        });
    } else {
      res.sendStatus(401);
    }
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.session) {
      res.sendStatus(401);
      return;
    }
    await db
      .delete(sessions)
      .where(eq(sessions.tokenHash, req.session.tokenHash));
    res.clearCookie('session_token');
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, _next: NextFunction) {
  // still need this even though i use authCheck in router, which
  // does exactly this for typescript to not throw warnings
  if (!req.session) {
    res.status(401).json({
      error: 'unauthorized',
    });
    return;
  }
  // this would retrieve the username by the userId from req.session
  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, req.session.userId))
    .limit(1);

  if (!user[0]) {
    console.log(
      'critical error: user is not found inside /me even though token is verified',
    );

    res.status(500).json({
      error: 'Internal server error',
    });
    return;
  }

  res.status(200).json({
    id: req.session.userId,
    username: user[0].username,
  });
}
