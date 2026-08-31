import express from 'express';
import { body } from 'express-validator';
import {
  getTickets,
  createTicket,
  assignTicket,
  deleteTicket,
  getMyTickets,
  updateTicketStatus,
  addComment,
} from '../controllers/ticketController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Protected routes for all authenticated users
router.use(verifyToken);

// Employee specific routes
router.get('/my', requireRole('employee'), getMyTickets);
router.put(
  '/:id/status',
  requireRole('employee'),
  [
    body('status', 'Status is required and must be valid').isIn(['Open', 'In Progress', 'Resolved']),
  ],
  updateTicketStatus
);


router.post(
  '/:id/comments',
  [
    body('text', 'Comment text is required').not().isEmpty(),
  ],
  addComment
);

// Admin specific routes
router.use(requireRole('admin'));

router.get('/', getTickets);

router.post(
  '/',
  [
    body('title', 'Title is required').not().isEmpty(),
    body('description', 'Description is required').not().isEmpty(),
    body('priority', 'Priority is required').isIn(['Low', 'Medium', 'High']),
    body('assignedTo', 'Assigned employee is required').not().isEmpty(),
  ],
  createTicket
);

router.put(
  '/:id/assign',
  [
    body('assignedTo', 'Assigned employee is required').not().isEmpty(),
  ],
  assignTicket
);
router.delete('/:id', deleteTicket);

export default router;
