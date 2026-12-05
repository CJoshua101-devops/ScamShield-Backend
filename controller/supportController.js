const prisma = require("../config/prisma");
const crypto = require("crypto");

// Generate a unique customer support ticket reference
const generateTicketNumber = () => {
  return `SCAM-${Date.now()}-${crypto.randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
};

// Validate support ticket status
const allowedStatuses = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

// @desc    Create a customer support ticket
// @route   POST /api/support/tickets
// @access  Public (visitors and registered users)
exports.createTicket = async (req, res) => {
  try {
    const {
      customerName,
      email,
      subject,
      category,
      message,
    } = req.body || {};

    // Validate required fields
    if (
      !customerName ||
      !email ||
      !subject ||
      !category ||
      !message
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide your name, email, subject, category, and message.",
      });
    }

    // Validate field types
    if (
      typeof customerName !== "string" ||
      typeof email !== "string" ||
      typeof subject !== "string" ||
      typeof category !== "string" ||
      typeof message !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields must contain valid text.",
      });
    }

    const cleanName = customerName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Validate support category against Prisma enum
    const allowedCategories = [
      "GENERAL_QUESTION",
      "ACCOUNT_LOGIN_ISSUE",
      "TECHNICAL_PROBLEM",
      "SCAM_CHECKER_ASSISTANCE",
      "COMPLAINT",
      "SUBSCRIPTION_BILLING",
    ];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid support category.",
      });
    }

    // Validate field lengths
    if (
      cleanName.length > 100 ||
      cleanEmail.length > 254 ||
      cleanSubject.length > 200 ||
      cleanMessage.length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more fields are too long.",
      });
    }

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanSubject ||
      !cleanMessage
    ) {
      return res.status(400).json({
        success: false,
        message: "Fields cannot contain only spaces.",
      });
    }

    // Get authenticated user ID when available
    const rawUserId = req.user?.userId ?? req.user?.id;
    const userId =
      rawUserId !== undefined && rawUserId !== null
        ? Number(rawUserId)
        : undefined;

    if (
      userId !== undefined &&
      (!Number.isInteger(userId) || userId <= 0)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authenticated user.",
      });
    }

    // Verify registered customer's identity
    let verifiedCustomerName = cleanName;
    let verifiedEmail = cleanEmail;

    if (userId !== undefined) {
      const authenticatedUser = await prisma.user.findUnique({
        where: {
          id: userId,
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (!authenticatedUser) {
        return res.status(401).json({
          success: false,
          message: "Authenticated user account not found.",
        });
      }

      if (
        authenticatedUser.email.toLowerCase() !== verifiedEmail
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Please use the email address associated with your account.",
        });
      }

      verifiedCustomerName = authenticatedUser.name;
      verifiedEmail = authenticatedUser.email.toLowerCase();
    }

    // Generate ticket reference
    const ticketNumber = generateTicketNumber();

    // Save ticket and initial customer message in PostgreSQL
    const ticket = await prisma.ticket.create({
      data: {
        ticketNumber,
        customerName: verifiedCustomerName,
        customerEmail: verifiedEmail,
        subject: cleanSubject,
        category,
        ...(userId !== undefined ? { userId } : {}),
        messages: {
          create: {
            senderType: "CUSTOMER",
            senderName: verifiedCustomerName,
            senderEmail: verifiedEmail,
            message: cleanMessage,
          },
        },
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Your support ticket has been created successfully.",
      ticket: {
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        category: ticket.category,
        status: ticket.status,
        customerName: ticket.customerName,
        customerEmail: ticket.customerEmail,
        createdAt: ticket.createdAt,
        messages: ticket.messages,
      },
    });
  } catch (error) {
    console.error("CREATE SUPPORT TICKET ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create support ticket. Please try again.",
    });
  }
};

// @desc    Track a support ticket using ticket number and email
// @route   POST /api/support/tickets/track
// @access  Public with customer email verification
exports.trackTicket = async (req, res) => {
  try {
    const { ticketNumber, email } = req.body || {};

    if (
      typeof ticketNumber !== "string" ||
      typeof email !== "string" ||
      !ticketNumber.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide your ticket number and email address.",
      });
    }

    const ticket = await prisma.ticket.findFirst({
      where: {
        ticketNumber: ticketNumber.trim(),
        customerEmail: email.trim().toLowerCase(),
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message:
          "Ticket not found. Check your ticket number and email.",
      });
    }

    return res.status(200).json({
      success: true,
      ticket: {
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        category: ticket.category,
        status: ticket.status,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        messages: ticket.messages,
      },
    });
  } catch (error) {
    console.error("TRACK SUPPORT TICKET ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve support ticket. Please try again.",
    });
  }
};

// @desc    Add a customer reply to an existing ticket
// @route   POST /api/support/tickets/reply
// @access  Public with ticket number and email verification
exports.addCustomerReply = async (req, res) => {
  try {
    const { ticketNumber, email, message } = req.body || {};

    if (
      typeof ticketNumber !== "string" ||
      typeof email !== "string" ||
      typeof message !== "string" ||
      !ticketNumber.trim() ||
      !email.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide your ticket number, email, and reply.",
      });
    }

    const cleanMessage = message.trim();

    if (cleanMessage.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Your reply must not exceed 5000 characters.",
      });
    }

    const ticket = await prisma.ticket.findFirst({
      where: {
        ticketNumber: ticketNumber.trim(),
        customerEmail: email.trim().toLowerCase(),
      },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message:
          "Ticket not found. Check your ticket number and email.",
      });
    }

    if (["RESOLVED", "CLOSED"].includes(ticket.status)) {
      return res.status(400).json({
        success: false,
        message:
          "This ticket is closed or resolved and cannot receive replies.",
      });
    }

    const reply = await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: "CUSTOMER",
        senderName: ticket.customerName,
        senderEmail: ticket.customerEmail,
        message: cleanMessage,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Your reply has been added successfully.",
      reply,
    });
  } catch (error) {
    console.error("ADD CUSTOMER REPLY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add your reply. Please try again.",
    });
  }
};

// @desc    Add a support agent or admin reply
// @route   POST /api/support/tickets/agent-reply
// @access  SUPPORT_AGENT and ADMIN
exports.addAgentReply = async (req, res) => {
  try {
    const { ticketNumber, message } = req.body || {};

    if (
      typeof ticketNumber !== "string" ||
      typeof message !== "string" ||
      !ticketNumber.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a ticket number and reply message.",
      });
    }

    const cleanMessage = message.trim();

    if (cleanMessage.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Your reply must not exceed 5000 characters.",
      });
    }

    const ticket = await prisma.ticket.findUnique({
      where: {
        ticketNumber: ticketNumber.trim(),
      },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    if (["RESOLVED", "CLOSED"].includes(ticket.status)) {
      return res.status(400).json({
        success: false,
        message: "This ticket is resolved or closed.",
      });
    }

    const agentId = Number(req.user?.userId ?? req.user?.id);

    if (!Number.isInteger(agentId) || agentId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid authenticated agent.",
      });
    }

    const agent = await prisma.user.findUnique({
      where: {
        id: agentId,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!agent) {
      return res.status(401).json({
        success: false,
        message: "Support agent account not found.",
      });
    }

    // Save reply and update ticket status together
    const result = await prisma.$transaction(async (tx) => {
      const reply = await tx.ticketMessage.create({
        data: {
          ticketId: ticket.id,
          senderType: "SUPPORT",
          senderName: agent.name,
          senderEmail: agent.email,
          message: cleanMessage,
        },
      });

      const updatedTicket = await tx.ticket.update({
        where: {
          id: ticket.id,
        },
        data: {
          status: "IN_PROGRESS",
        },
      });

      return {
        reply,
        ticket: updatedTicket,
      };
    });

    return res.status(201).json({
      success: true,
      message: "Support agent reply added successfully.",
      reply: result.reply,
      ticket: result.ticket,
    });
  } catch (error) {
    console.error("ADD AGENT REPLY ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Unable to add support agent reply. Please try again.",
    });
  }
};

// @desc    Get all support tickets
// @route   GET /api/support/tickets
// @access  SUPPORT_AGENT and ADMIN
exports.getAllTickets = async (req, res) => {
  try {
    const tickets = await prisma.ticket.findMany({
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    console.error("GET ALL SUPPORT TICKETS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve support tickets.",
    });
  }
};

// @desc    Get one support ticket by ticket number
// @route   GET /api/support/tickets/:ticketNumber
// @access  SUPPORT_AGENT and ADMIN
exports.getTicketByNumber = async (req, res) => {
  try {
    const { ticketNumber } = req.params;

    const ticket = await prisma.ticket.findUnique({
      where: {
        ticketNumber,
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    return res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    console.error("GET SUPPORT TICKET ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve support ticket.",
    });
  }
};

// @desc    Update support ticket status
// @route   PATCH /api/support/tickets/:ticketNumber/status
// @access  SUPPORT_AGENT and ADMIN
exports.updateTicketStatus = async (req, res) => {
  try {
    const { ticketNumber } = req.params;
    const { status } = req.body || {};

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket status.",
        allowedStatuses,
      });
    }

    const ticket = await prisma.ticket.findUnique({
      where: {
        ticketNumber,
      },
    });

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    const updatedTicket = await prisma.ticket.update({
      where: {
        ticketNumber,
      },
      data: {
        status,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Ticket status updated successfully.",
      ticket: updatedTicket,
    });
  } catch (error) {
    console.error("UPDATE TICKET STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update ticket status.",
    });
  }
};

// @desc    Get all tickets belonging to authenticated customer
// @route   GET /api/support/tickets/my-tickets
// @access  Authenticated users
exports.getMyTickets = async (req, res) => {
  try {
    const userId = Number(req.user?.userId ?? req.user?.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid authenticated user.",
      });
    }

    const tickets = await prisma.ticket.findMany({
      where: {
        userId,
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    console.error("GET CUSTOMER TICKETS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your support tickets.",
    });
  }
};