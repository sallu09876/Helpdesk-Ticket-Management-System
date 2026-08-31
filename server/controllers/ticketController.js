import Ticket from '../models/Ticket.js';
import { validationResult } from 'express-validator';

// @desc    Get all tickets
// @route   GET /api/tickets
// @access  Private/Admin
export const getTickets = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 10, sort = 'latest' } = req.query;

    const query = {};
    if (status) {
      query.status = status;
    }
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const sortOptions = {};
    if (sort === 'latest') {
      sortOptions.createdAt = -1;
    } else {
      sortOptions.createdAt = 1;
    }

    const limitNum = Math.min(parseInt(limit) || 10, 100);
    const pageNum = parseInt(page) || 1;

    const [tickets, total] = await Promise.all([
      Ticket.find(query)
        .populate('assignedTo', 'name email department')
        .populate('createdBy', 'name email')
        .populate('comments.user', 'name')
        .populate('activityLog.performedBy', 'name')
        .sort(sortOptions)
        .limit(limitNum)
        .skip((pageNum - 1) * limitNum)
        .lean(),
      Ticket.countDocuments(query)
    ]);

    res.json({
      tickets,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      total,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a ticket
// @route   POST /api/tickets
// @access  Private/Admin
export const createTicket = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400);
      return res.json({ message: 'Validation error', errors: errors.array() });
    }

    const { title, description, priority, assignedTo } = req.body;

    const ticket = new Ticket({
      title,
      description,
      priority,
      assignedTo,
      createdBy: req.user._id,
      activityLog: [{
        action: 'Ticket Created',
        performedBy: req.user._id,
      }]
    });

    const createdTicket = await ticket.save();
    res.status(201).json(createdTicket);
  } catch (error) {
    next(error);
  }
};

// @desc    Assign a ticket
// @route   PUT /api/tickets/:id/assign
// @access  Private/Admin
export const assignTicket = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400);
      return res.json({ message: 'Validation error', errors: errors.array() });
    }

    const { assignedTo } = req.body;
    
    if (!assignedTo) {
      res.status(400);
      throw new Error('Please provide an employee to assign to');
    }

    const ticket = await Ticket.findById(req.params.id);

    if (ticket) {
      ticket.assignedTo = assignedTo;
      ticket.activityLog.push({
        action: 'Ticket Reassigned',
        performedBy: req.user._id,
        details: `Reassigned to employee ID: ${assignedTo}`
      });
      const updatedTicket = await ticket.save();
      res.json(updatedTicket);
    } else {
      res.status(404);
      throw new Error('Ticket not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a ticket
// @route   DELETE /api/tickets/:id
// @access  Private/Admin
export const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (ticket) {
      await ticket.deleteOne();
      res.json({ message: 'Ticket removed' });
    } else {
      res.status(404);
      throw new Error('Ticket not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in employee tickets
// @route   GET /api/tickets/my
// @access  Private/Employee
export const getMyTickets = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 10, sort = 'latest' } = req.query;

    const query = { assignedTo: req.user._id };
    if (status) {
      query.status = status;
    }
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const sortOptions = {};
    if (sort === 'latest') {
      sortOptions.createdAt = -1;
    } else {
      sortOptions.createdAt = 1;
    }

    const limitNum = Math.min(parseInt(limit) || 10, 100);
    const pageNum = parseInt(page) || 1;

    const [tickets, total] = await Promise.all([
      Ticket.find(query)
        .populate('createdBy', 'name email')
        .populate('comments.user', 'name')
        .populate('activityLog.performedBy', 'name')
        .sort(sortOptions)
        .limit(limitNum)
        .skip((pageNum - 1) * limitNum)
        .lean(),
      Ticket.countDocuments(query)
    ]);

    res.json({
      tickets,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      total,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ticket status
// @route   PUT /api/tickets/:id/status
// @access  Private/Employee
export const updateTicketStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400);
      return res.json({ message: 'Validation error', errors: errors.array() });
    }

    const { status } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (ticket) {
      // Check if ticket is assigned to the logged in employee
      if (ticket.assignedTo.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to update this ticket');
      }

      ticket.status = status || ticket.status;
      ticket.activityLog.push({
        action: 'Status Updated',
        performedBy: req.user._id,
        details: `Status changed to ${status}`
      });
      const updatedTicket = await ticket.save();
      res.json(updatedTicket);
    } else {
      res.status(404);
      throw new Error('Ticket not found');
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Add a comment to a ticket
// @route   POST /api/tickets/:id/comments
// @access  Private
export const addComment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400);
      return res.json({ message: 'Validation error', errors: errors.array() });
    }

    const { text } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (ticket) {
      // Employees can only comment on tickets assigned to them
      if (req.user.role === 'employee' && ticket.assignedTo.toString() !== req.user._id.toString()) {
        res.status(403);
        throw new Error('Not authorized to comment on this ticket');
      }

      ticket.comments.push({
        user: req.user._id,
        text,
      });

      ticket.activityLog.push({
        action: 'Comment Added',
        performedBy: req.user._id,
      });

      const updatedTicket = await ticket.save();
      
      // We want to return the populated ticket so the frontend gets the user's name immediately
      const populatedTicket = await Ticket.findById(updatedTicket._id)
        .populate('assignedTo', 'name email department')
        .populate('createdBy', 'name email')
        .populate('comments.user', 'name')
        .populate('activityLog.performedBy', 'name')
        .lean();

      res.status(201).json(populatedTicket);
    } else {
      res.status(404);
      throw new Error('Ticket not found');
    }
  } catch (error) {
    next(error);
  }
};
