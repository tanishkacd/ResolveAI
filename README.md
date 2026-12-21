ResolveAI 🤖

Your AI-Powered Intelligent Problem Solving Assistant

ResolveAI is a full-stack AI-powered application designed to help users solve problems, interact with an intelligent AI assistant, and analyze programming challenges through natural language conversations.

Built using React, Spring Boot, PostgreSQL, and Google’s Gemini API, ResolveAI combines an interactive frontend with a secure backend and persistent chat history.

🌐 Live Demo

Live Application: https://resolve-ai-nine-lilac.vercel.app

Backend:https://resolveai-2kom.onrender.com

✨ Features

- AI Chat Assistant: Interact with Google’s Gemini AI through a conversational interface.
- Problem Analyzer: Analyze programming problems and receive AI-generated explanations and solutions.
- User Authentication: Secure signup and login using JWT authentication.
- Chat Management: Create, rename, and delete conversations.
- Persistent Chat History: Store and retrieve conversations using PostgreSQL.
- Responsive Interface: Access the application across desktop and mobile devices.

🛠️ Tech Stack

Frontend

- React.js
- Vite
- JavaScript
- CSS

Backend

- Java
- Spring Boot
- Spring Security
- JWT Authentication
- REST APIs

Database

- PostgreSQL
- Neon Database
- Spring Data JPA
- Hibernate

AI Integration

- Google Gemini API

Deployment

- Vercel – Frontend
- Render – Backend
- Neon – Database

🏗️ Architecture

             USER
               |
               v
       React + Vite Frontend
            (Vercel)
               |
               v
        REST API Requests
               |
               v
       Spring Boot Backend
             (Render)
               |
        +------+------+
        |             |
        v             v

PostgreSQL Gemini API
(Neon) (Google AI)
| |
+------+------+
|
v
AI-Generated Response
|
v
React Frontend

🔐 Security

- JWT-based authentication.
- Password hashing using BCrypt.
- Spring Security configuration.
- CORS configuration for production frontend access.
- Environment variables for sensitive configuration.
- Stateless session management.

🚀 Getting Started

Prerequisites

- Java 17 or compatible configured Java version.
- Maven.
- Node.js and npm.
- PostgreSQL database.
- Google Gemini API key.

1. Clone the Repository

git clone https://github.com/tanishkacd/ResolveAI.git
cd ResolveAI

2. Backend Setup

Navigate to the backend:

cd backend

Configure your environment variables:

DB_URL=your_database_url
DB_USERNAME=your_database_username
DB_PASSWORD=your_database_password
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key

Start the Spring Boot application using your project’s configured build tool.

3. Frontend Setup

Navigate to the frontend:

cd frontend
npm install

Create a .env file:

VITE_API_URL=http://localhost:8080

Start the development server:

npm run dev

📂 Project Structure

ResolveAI/
│
├── backend/
│ └── src/
│ └── main/
│ ├── java/
│ └── resources/
│
├── frontend/
│ ├── src/
│ ├── public/
│ └── package.json
│
└── README.md

🎯 Project Objectives

- Integrate generative AI into a practical problem-solving application.
- Build secure REST APIs using Spring Boot.
- Implement authentication and authorization using JWT.
- Manage persistent conversational data using PostgreSQL.
- Deploy a full-stack application using cloud platforms.

👩‍💻 Developer

Tanishka Shandilya

GitHub: https://github.com/tanishkacd

⸻

⭐ If you find ResolveAI interesting, consider giving this repository a star!
