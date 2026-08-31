# Helpdesk System Codebase Explanation

## 1. Architecture Summary
The app is a standard MERN Single Page Application (SPA). React (`client`) handles the UI state and routes, proxying API calls to Express (`server`) via Vite to bypass CORS issues during dev. Express handles business logic, interacting with MongoDB via Mongoose. Auth relies on a stateless HTTP-only JWT approach: the server issues a JWT on login, sets it in a secure cookie, and reads it on subsequent requests using `cookie-parser` to identify the user before processing routes.

## 2. Folder-by-Folder Breakdown
### `server/` (Express API)
- `models/`: Mongoose schemas (`User.js`, `Ticket.js`). Defines data structure, validation, and references.
- `routes/`: Express routers (`authRoutes.js`, `ticketRoutes.js`). Maps URLs to controllers and applies middleware (rate limiting, auth).
- `controllers/`: Core business logic (`ticketController.js`, `authController.js`). Extracts `req` data, calls Mongoose, and sends `res`.
- `middleware/`: Reusable logic injected before controllers. `auth.js` contains `verifyToken` and `requireRole`.
- `server.js`: Entry point. Wires up Express, middleware (Helmet, CORS, cookie-parser), routes, and connects to MongoDB.

### `client/` (React SPA)
- `src/components/`: Reusable UI pieces (`ProtectedRoute.jsx`, `Pagination.jsx`, `TicketDetailsModal.jsx`).
- `src/pages/`: Full route views (`Login.jsx`, `admin/AdminDashboard.jsx`, `employee/EmployeeDashboard.jsx`).
- `src/context/`: Global state. `AuthContext.jsx` manages the current logged-in `user` state globally.
- `src/utils/`: Helpers. `api.js` exports a pre-configured Axios instance that intercepts 401s and attaches credentials.

## 3. Auth Flow Walkthrough
1. **Login Request:** User submits form in `Login.jsx`, which calls `AuthContext.login()`, triggering `api.post('/auth/login')`.
2. **Password Check:** `authController.js` (`loginUser`) finds the user, explicitly selects the hidden password hash, and uses `bcrypt.compare` via `user.matchPassword()`.
3. **JWT Issued:** If valid, `generateTokenAndSetCookie` creates a token with `user._id` (signed via `JWT_SECRET`).
4. **Stored on Client:** The token is sent back attached as an `httpOnly`, `sameSite=lax` cookie (not accessible to JS). The user data (name, role) is sent in the JSON body and saved to React context/`localStorage`.
5. **Future Requests:** Client Axios (`api.js`) uses `withCredentials: true`, automatically attaching the cookie to every request.
6. **Middleware Verification:** `verifyToken` (`middleware/auth.js`) reads `req.cookies.jwt`, verifies it with `jsonwebtoken`, fetches the user from MongoDB, and attaches it to `req.user`.
7. **Role Check:** `requireRole('admin')` checks `req.user.role` before allowing access to admin-only routes.

## 4. Data Model Relationships
- **Link:** `Ticket.assignedTo` is an `ObjectId` referencing the `User` model.
- **Reference vs Embed:** Users are referenced rather than embedded because employee data (like department or name changes) needs to be centralized. If we embedded the user inside the ticket, updating an employee's name would require hunting down and updating every single ticket they were ever assigned to. References allow us to use `.populate('assignedTo')` to dynamically join the latest user data on read.

## 5. Core Features
- **Create Ticket:** `createTicket` (`ticketController.js`). Uses `req.user._id` for `createdBy`. Pushes a "Ticket Created" event into the embedded `activityLog` array.
- **Assign Ticket:** `assignTicket` (`ticketController.js`). Admin selects a user dropdown; sends `PUT /tickets/:id/assign`. Updates `ticket.assignedTo` and logs "Ticket Reassigned".
- **Update Status:** `updateTicketStatus` (`ticketController.js`). Employee sends `PUT /tickets/:id/status`. Backend strictly verifies `ticket.assignedTo === req.user._id` before allowing the update. Logs "Status Updated".
- **Delete Ticket:** `deleteTicket` (`ticketController.js`). Admin-only `DELETE /tickets/:id`. Calls `ticket.deleteOne()`.

## 6. Design Decisions
- **JWT via Cookies vs Sessions:** Used JWTs for statelessness (server doesn't need to store session data in memory/DB), but put them in `httpOnly` cookies rather than `localStorage` to entirely mitigate Cross-Site Scripting (XSS) token theft.
- **Role-based Middleware:** Extracted `requireRole` into middleware instead of checking `req.user.role` inside every controller to keep controllers focused on business logic (Single Responsibility Principle) and ensure security checks are declarative at the router level (`ticketRoutes.js`).
- **Feature-based Folders:** Split routes, controllers, and models. This is standard MVC pattern, making it easy for any Node developer to navigate.
- **What I'd change with more time:** Add a global error handling middleware in Express to catch all exceptions and format them consistently, rather than relying on `next(error)` without a dedicated handler at the bottom of `server.js`. 

## 7. Known Trade-offs / Shortcuts (2-hour constraint)
- **Pagination in UI:** The frontend fetches tickets dynamically, but relies on a simple `<Pagination>` component doing full refetches. A more robust app would cache pages (e.g. React Query) or use cursor-based pagination for infinite scroll.
- **Real-time updates:** Dashboards require manual refresh (via the `RefreshCw` button). WebSockets (`Socket.io`) would be better for real-time ticket updates/comments.
- **Activity Log Schema:** Embedded `activityLog` directly into the `Ticket` document. At massive scale, this array could exceed the 16MB MongoDB document limit. In a true enterprise app, `Activity` would be a separate collection referencing the `TicketId`.
