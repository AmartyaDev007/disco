import express from 'express';
import cookieParser from 'cookie-parser';
import { validateSession } from './middleware/session.js';
import messageRouter from './routes/messages.js';
import authRouter from './routes/auth.js';
import { unknownEnpoint } from './middleware/unknownEndpoint.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(validateSession);

app.use('/api/auth', authRouter);
app.use('/api/messages', messageRouter);

app.use(errorHandler);
app.use(unknownEnpoint);
