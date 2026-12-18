
# AI Learning Platform – System Architecture

## 1. Overview

The AI Learning Platform follows a client-server architecture.

The frontend communicates with the backend through REST APIs. The backend processes requests, interacts with MongoDB, and connects to external services such as OpenAI and SMTP.

## 2. Technology Layers

### Frontend Layer
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios
- React Router
- Socket.IO Client

Responsibilities:
- Display user interfaces.
- Manage authentication.
- Display courses and lessons.
- Track learning progress.
- Support quizzes and AI conversations.
- Display real-time notifications.

### Backend Layer
- Node.js
- Express.js
- Mongoose

Responsibilities:
- Handle API requests.
- Authenticate users.
- Apply role-based authorization.
- Validate incoming data.
- Execute business logic.
- Communicate with the database.

### Database Layer
- MongoDB Atlas
- Mongoose models

Responsibilities:
- Store users and courses.
- Store modules and lessons.
- Maintain enrollment records.
- Track student progress.
- Store quizzes and attempts.
- Store notifications and announcements.

### AI Layer
- OpenAI API

Responsibilities:
- Generate summaries.
- Explain learning topics.
- Generate quiz questions.
- Answer course-related questions.
- Support AI conversations.

### Real-Time Layer
- Socket.IO

Responsibilities:
- Establish real-time connections.
- Authenticate socket connections.
- Deliver real-time notifications.

### Email Layer
- Nodemailer
- SMTP

Responsibilities:
- Send email verification messages.
- Send password reset emails.
- Support account-related communication.

## 3. Backend Request Flow

1. User sends a request from the frontend.
2. Axios sends the HTTP request.
3. Express receives the request.
4. Middleware checks authentication and authorization.
5. Zod validates request data.
6. Controller handles the request.
7. Service executes business logic.
8. Mongoose communicates with MongoDB.
9. Backend sends the response.
10. Frontend displays the result.

## 4. Authentication Flow

1. User registers.
2. Password is hashed using bcrypt.
3. Verification email is sent.
4. User verifies email.
5. User logs in.
6. Backend generates access and refresh tokens.
7. Frontend stores tokens according to the implemented session strategy.
8. Protected APIs verify the access token.
9. Refresh token rotation provides a new token pair when required.

## 5. Learning Flow

1. Instructor creates a course.
2. Instructor adds modules.
3. Instructor adds lessons.
4. Instructor publishes the course.
5. Student enrolls.
6. Student accesses course content.
7. Student completes lessons.
8. Backend updates progress.
9. Frontend displays course completion percentage.

## 6. Quiz Flow

1. Instructor creates a quiz.
2. Instructor adds questions.
3. AI can generate additional questions.
4. Instructor reviews and approves AI questions.
5. Quiz is published.
6. Student starts an attempt.
7. Student submits answers.
8. Backend evaluates the attempt.
9. Student views the result.

## 7. AI Request Flow

1. User submits a learning request.
2. Backend validates the request.
3. Backend calls the OpenAI API.
4. AI generates a response.
5. Backend processes and returns the response.
6. Frontend displays the generated content.

## 8. Security Architecture

- JWT authentication.
- Role-based access control.
- Bcrypt password hashing.
- Zod request validation.
- Helmet security headers.
- CORS configuration.
- API rate limiting.
- Centralized error handling.
- Environment-based secret management.
