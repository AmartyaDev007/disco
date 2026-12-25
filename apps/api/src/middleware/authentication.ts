import type { NextFunction, Response, Request } from 'express';

export const authCheck = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session) {
    res.status(401).json({
      error: 'unauthorized',
    });
    return;
  }
  next();
};
