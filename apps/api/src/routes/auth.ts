import { Router } from 'express';
import * as authController from '../controllers/auth.js';
import { authCheck } from '../middleware/authentication.js';
const router: Router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authCheck, authController.logout);
router.get('/me', authCheck, authController.me);

export default router;
