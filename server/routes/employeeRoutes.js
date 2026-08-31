import express from 'express';
import { body } from 'express-validator';
import { getEmployees, createEmployee } from '../controllers/employeeController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Protected routes for admin only
router.use(verifyToken);
router.use(requireRole('admin'));

router.get('/', getEmployees);

router.post(
  '/',
  [
    body('name', 'Name is required').not().isEmpty(),
    body('email', 'Please include a valid email').isEmail(),
    body('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    body('department', 'Department is required for employees').not().isEmpty(),
  ],
  createEmployee
);

export default router;
