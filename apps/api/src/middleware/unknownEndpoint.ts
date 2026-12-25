import type { Request, Response } from 'express';

export function unknownEnpoint(_req: Request, res: Response) {
  res.status(404).json({
    error: 'unknown endpoint',
  });
}
