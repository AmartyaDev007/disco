import { Router } from 'express';
import * as messageController from '../controllers/messages.js';

const router: Router = Router();

router.get('/', messageController.getMessages);

export default router;
