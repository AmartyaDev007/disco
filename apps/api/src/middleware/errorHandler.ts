import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: error.issues,
    });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({
      error: 'Invalid Body',
    });
    return;
  }
  console.error(error);
  res.status(500).json({
    error: 'internal server error',
  });
};
