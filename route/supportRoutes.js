const express = require("express");

const router = express.Router();

// Authentication and authorization middleware
const {
  optionalProtect,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Support ticket controllers
const {
  createTicket,
  trackTicket,
  addCustomerReply,
  addAgentReply,
  getAllTickets,
  getTicketByNumber,
  updateTicketStatus,
  getMyTickets,
} = require("../controller/supportController");

// ==========================================
// CUSTOMER SUPPORT ROUTES
// ==========================================

// 1. Create a support ticket
// Public visitors and authenticated customers
router.post(
  "/tickets",
  optionalProtect,
  createTicket
);

// 2. Track a ticket using ticket number and email
router.post(
  "/tickets/track",
  trackTicket
);

// 3. Customer replies to an existing ticket
router.post(
  "/tickets/reply",
  addCustomerReply
);

// 4. Get tickets belonging to the authenticated customer
router.get(
  "/tickets/my-tickets",
  protect,
  getMyTickets
);

// ==========================================
// SUPPORT AGENT / ADMIN ROUTES
// All routes below require authentication
// and SUPPORT_AGENT or ADMIN role.
// ==========================================

// 5. Support agent or admin replies to a ticket
router.post(
  "/tickets/agent-reply",
  protect,
  authorizeRoles("SUPPORT_AGENT", "ADMIN"),
  addAgentReply
);

// 6. Get all support tickets
router.get(
  "/tickets",
  protect,
  authorizeRoles("SUPPORT_AGENT", "ADMIN"),
  getAllTickets
);

// 7. Get one ticket by ticket number
router.get(
  "/tickets/:ticketNumber",
  protect,
  authorizeRoles("SUPPORT_AGENT", "ADMIN"),
  getTicketByNumber
);

// 8. Update ticket status
router.patch(
  "/tickets/:ticketNumber/status",
  protect,
  authorizeRoles("SUPPORT_AGENT", "ADMIN"),
  updateTicketStatus
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;