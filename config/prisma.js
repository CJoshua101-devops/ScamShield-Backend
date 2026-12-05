const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require('@prisma/adapter-pg');

// PostgreSQL connection adapter
const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL
});

// Initialize Prisma Client
const prisma = new PrismaClient({
    adapter
});

module.exports = prisma;