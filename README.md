ScamShield Backend

About ScamShield

ScamShield is a scam detection and protection platform designed to help users identify suspicious activities and stay safe from online scams.

This repository contains the backend implementation of ScamShield.

Technologies Used

* Node.js
* Express.js
* PostgreSQL
* MongoDB Atlas
* Prisma ORM
* JWT Authentication
* bcrypt
* Nodemailer

Core Features

* User registration and login
* Secure password hashing
* JWT-based authentication
* Forgot password and password reset
* Email notifications
* Scam detection for links, messages, phone numbers and emails
* Customer support ticket management
* Protected API routes

Project Structure

* config/ – Application configuration
* controller/ – Backend request handlers
* middleware/ – Authentication and request middleware
* models/ – Data models
* prisma/ – Database schema and migrations
* route/ – API routes
* utils/ – Helper utilities

Getting Started

1. Clone the repository.
2. Install dependencies using npm install.
3. Configure your environment variables in a .env file.
4. Run the required Prisma database setup commands.
5. Start the backend server using the appropriate script in package.json.

Security

Never commit your .env file, database credentials, email app passwords or JWT secrets to GitHub.

Project Status

Backend development and API testing are in progress.