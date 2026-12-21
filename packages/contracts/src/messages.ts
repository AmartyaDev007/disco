import { z } from 'zod';

export const messageSchema = z.string().min(1);

export type Message = z.infer<typeof messageSchema>;
