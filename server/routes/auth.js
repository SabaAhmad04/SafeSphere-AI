import { Router } from 'express';
import { login, demoLogin, getProfile, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.post('/login', login);
router.post('/demo-login', demoLogin);
router.post('/register', register);
router.get('/profile', authenticate, getProfile);
export default router;
