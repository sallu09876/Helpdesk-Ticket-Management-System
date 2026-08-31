import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Ticket from './models/Ticket.js';

dotenv.config();

connectDB();

const seedData = async () => {
  try {
    await User.deleteMany();
    await Ticket.deleteMany();

    const usersToSeed = [
      {
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'password123',
        role: 'admin',
      },
      {
        name: 'Employee One',
        email: 'emp1@test.com',
        password: 'password123',
        role: 'employee',
        department: 'IT Support',
      },
      {
        name: 'Employee Two',
        email: 'emp2@test.com',
        password: 'password123',
        role: 'employee',
        department: 'HR',
      },
    ];

    const createdUsers = await User.create(usersToSeed);
    
    const adminId = createdUsers[0]._id;
    const emp1Id = createdUsers[1]._id;
    const emp2Id = createdUsers[2]._id;

    const tickets = [
      {
        title: 'Cannot access internal portal',
        description: 'I am getting a 403 Forbidden error when trying to access the HR portal.',
        priority: 'High',
        status: 'Open',
        assignedTo: emp1Id,
        createdBy: adminId,
      },
      {
        title: 'Requesting new monitor',
        description: 'My current monitor is flickering, requesting a replacement.',
        priority: 'Low',
        status: 'In Progress',
        assignedTo: emp1Id,
        createdBy: adminId,
      },
      {
        title: 'Onboarding access for new hire',
        description: 'Please provision accounts for the new engineer starting next Monday.',
        priority: 'Medium',
        status: 'Resolved',
        assignedTo: emp2Id,
        createdBy: adminId,
      }
    ];

    await Ticket.insertMany(tickets);

    console.log('Data Imported!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

seedData();
