import express from 'express';
import { body } from 'express-validator';
import { loginUser, registerUser, logoutUser } from '../controllers/authController.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Increased limit for testing
  message: { message: 'Too many login attempts, please try again after 15 minutes' },
});

router.post(
  '/register',
  [
    body('name', 'Name is required').not().isEmpty(),
    body('email', 'Please include a valid email').isEmail(),
    body('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
  ],
  registerUser
);

router.post('/login', loginLimiter, loginUser);
router.post('/logout', logoutUser);

export default router;
