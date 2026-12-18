
# AI-Powered Learning and Assessment Platform

An AI-powered learning platform where students can access courses, study learning materials, track progress, take quizzes, and interact with an AI learning assistant.

## Features

- User registration and authentication
- Email verification and password recovery
- Role-based access control
- Course and module management
- Lesson and learning material management
- Student course enrollment
- Learning progress tracking
- Quiz creation and assessment
- AI-generated quiz questions
- AI-powered learning assistance
- Real-time notifications
- Course announcements
- API documentation using Swagger

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios
- React Router
- Socket.IO Client

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- Bcrypt
- Socket.IO
- Zod
- Nodemailer
- Swagger / OpenAPI

### AI Integration
- OpenAI API

### Testing
- Jest
- Supertest
- React Testing Library

## Project Structure

AI-Learning-Platform/
|
|-- frontend/
|   |-- src/
|   |-- public/
|   |-- package.json
|
|-- backend/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- services/
|   |   |-- socket/
|   |   |-- tests/
|   |   |-- utils/
|   |   |-- validators/
|   |
|   |-- package.json
|
|-- docs/
|-- .gitignore
|-- README.md

## Installation

### 1. Clone the Repository

git clone YOUR_REPOSITORY_URL

cd AI-Learning-Platform

### 2. Backend Setup

cd backend

npm install

Create a .env file using .env.example.

Configure your environment variables.

Start backend:

npm run dev

### 3. Frontend Setup

Open another terminal:

cd frontend

npm install

Create a .env file using .env.example.

Start frontend:

npm run dev

## Environment Variables

Configure the following variables in the backend .env file:

PORT=
NODE_ENV=
MONGODB_URI=
CLIENT_URL=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
OPENAI_API_KEY=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=

Frontend .env:

VITE_API_BASE_URL=http://localhost:5000/api

Never commit actual environment secrets.

## API Documentation

After starting the backend, open:

http://localhost:5000/api-docs

Swagger UI provides interactive API documentation.

## Security

- JWT authentication
- Password hashing with bcrypt
- Role-based authorization
- Request validation using Zod
- Security headers using Helmet
- API rate limiting
- Centralized error handling
- Environment-based secret management

## License

This project is developed for educational and learning purposes.
