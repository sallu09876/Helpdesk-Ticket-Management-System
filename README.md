# MERN Stack Helpdesk Ticket Management System

This is a complete full-stack Helpdesk Ticket Management System built with the MERN stack (MongoDB, Express, React, Node.js).

## Features

### Admin
- View all tickets across the organization
- Create new tickets
- Assign/Reassign tickets to employees
- Delete tickets
- Create new employee accounts

### Employee
- View only assigned tickets
- Update ticket status (Open, In Progress, Resolved)

## Tech Stack
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT (Authentication), bcrypt (Password Hashing)
- **Frontend:** React, Vite, React Router, Axios, plain CSS

## Project Structure
- `/server` - Backend Node.js/Express API
- `/client` - Frontend React application

## Setup Instructions

### Prerequisites
- Node.js installed
- MongoDB URI (already provided in the `.env` configuration)

### Backend Setup
1. Navigate to the server directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the `.env.example` to `.env` (already done by the setup, but if needed):
   ```bash
   cp .env.example .env
   ```
4. **Seed the Database:**
   To make the app immediately testable, run the seed script to create an admin and some employees:
   ```bash
   npm run seed
   ```
   *Note: This will clear existing data and insert the default users.*
5. Start the development server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to the client directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

## Default Credentials
After running the seed script, you can log in with:
- **Admin User:** `admin@test.com` / `password123`
- **Employee 1:** `emp1@test.com` / `password123`
- **Employee 2:** `emp2@test.com` / `password123`

## API Routes

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/login` | Authenticate user & get token | Public |
| POST | `/api/auth/register` | Register a new admin (utility) | Public |
| GET | `/api/tickets` | Get all tickets | Admin |
| POST | `/api/tickets` | Create a new ticket | Admin |
| PUT | `/api/tickets/:id/assign` | Assign ticket to employee | Admin |
| DELETE | `/api/tickets/:id` | Delete a ticket | Admin |
| GET | `/api/employees` | List all employees | Admin |
| POST | `/api/employees` | Create a new employee | Admin |
| GET | `/api/tickets/my` | Get logged in employee tickets | Employee |
| PUT | `/api/tickets/:id/status`| Update ticket status | Employee |

## Known Limitations / Skipped due to time
- Advanced pagination and search filters in the UI were skipped in favor of a clean, robust, and working application, though the backend supports basic search and limit parameters.
- No password recovery mechanism.
- The UI styling is functional and clean, emphasizing readability without relying on external UI frameworks (like Tailwind or Material UI).
