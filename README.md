
# LearnSphere – AI-Powered Learning and Assessment Platform

LearnSphere is an AI-powered learning platform where students can access courses, study learning materials, track progress, take quizzes, and interact with an AI learning assistant.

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
- Google Gemini API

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
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=

Frontend .env:

VITE_API_BASE_URL=http://localhost:5000/api

Never commit actual environment secrets.

## Development Demo Course Data

The demo seed scripts require an explicit development opt-in and verify the
connected database name before writing. Set these variables only in a local
development shell or an untracked `.env` file:

```powershell
$env:NODE_ENV = "development"
$env:ALLOW_DEMO_SEED = "true"
$env:DEMO_DB_NAME = "learnai_dev"
$env:DEMO_PASSWORD = "<your-local-demo-password-with-at-least-12-characters>"
```

For a local development database whose name does not include `dev`,
`development`, `demo`, or `test`, also set `DEMO_DB_CONFIRM_NAME` to that exact
database name. Production-like names are always rejected.

From `backend/`, run `npm run seed:catalog` to create the demo instructors,
categories, published courses, modules, and lessons. To separately add optional
demo students and enrollments, run `npm run seed:enrollments` after the catalogue
seed. `npm run seed:demo` retains the additional sample quiz and announcement
records, but does not create enrollments. Existing records are not overwritten.

The demo instructor accounts are `elena.instructor@learnai.demo` and
`marcus.instructor@learnai.demo`. Optional demo students use
`aarav.student@learnai.demo`, `sophia.student@learnai.demo`, and
`liam.student@learnai.demo`. Their local password is the value supplied through
`DEMO_PASSWORD`; it is never printed or committed.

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
