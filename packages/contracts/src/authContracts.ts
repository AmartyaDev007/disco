import { z } from 'zod';

export const newUserContract = z.strictObject({
  username: z.string().min(3).max(12),
  password: z.string().min(3).max(32),
});

export const userResponseContract = z.strictObject({
  id: z.number(),
  username: z.string(),
});

export type NewUser = z.infer<typeof newUserContract>;
export type UserResponse = z.infer<typeof userResponseContract>;
