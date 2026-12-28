
# LearnSphere

### An AI-Assisted Learning and Assessment Platform

<p align="center">
  <strong>Learn • Practice • Assess • Grow</strong>
</p>

<p align="center">
  An all-in-one educational platform designed for Students, Instructors, and Administrators.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" />
</p>

<p align="center">
  <a href="https://github.com/iamrohit76/ai-learning-platform/actions/workflows/frontend.yml">
    <img src="https://github.com/iamrohit76/ai-learning-platform/actions/workflows/frontend.yml/badge.svg" alt="Frontend checks" />
  </a>
</p>

<p align="center">
  <a href="#preview">Preview</a> •
  <a href="#features">Features</a> •
  <a href="#technology-stack">Technology</a> •
  <a href="#quick-start">Installation</a> •
  <a href="#demo-accounts">Demo Accounts</a> •
  <a href="#testing">Testing</a> •
  <a href="#documentation">Documentation</a>
</p>

---

## 📌 Table of Contents

<details open>
<summary><strong>Explore Documentation</strong></summary>

- [About the Project](#about-the-project)
- [Preview](#preview)
- [Features](#features)
  - [Student Portal](#1-student-portal)
  - [Instructor Studio](#2-instructor-studio)
  - [Administration](#3-administration)
  - [AI Study Tools](#4-ai-study-tools)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Demo Accounts](#demo-accounts)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Security](#security)
- [Deployment](#deployment)
- [License](#license)

</details>

---

## 🎯 About the Project

**LearnSphere** is an AI-assisted Learning and Assessment Platform designed to provide a complete digital learning environment for students, instructors, and administrators.

The platform combines course management, interactive learning, assessments, AI-powered assistance, notifications, and performance tracking in one application.

Students can explore courses, enroll in learning programs, watch lectures, access learning materials, take quizzes, track progress, and earn certificates.

Instructors can create courses, organize modules and lessons, upload materials, generate quiz drafts using AI, monitor students, and analyze assessment performance.

Administrators can manage users, courses, enrollments, content, announcements, and platform analytics.

**The main goal is to make online learning more interactive, structured, personalized, and accessible through AI-powered educational tools.**

---

# 🖥️ Preview

### Student Dashboard

![Student Dashboard](docs/day28/dashboard.png)

### Course and Learning Experience

| My Courses | Lesson Workspace |
|:---:|:---:|
| ![My Courses](docs/day28/courses.png) | ![Lesson Workspace](docs/day28/lesson.png) |

### Additional Screenshots

| Mobile Dashboard | Progress Report | Certificate |
|---|---|---|
| [View Mobile Dashboard](docs/day28/mobile.png) | [View Progress Report](docs/day28/progress.png) | [View Certificate](docs/day28/certificate.png) |

---

# ✨ Features

## 1. Student Portal

Students get a personalized learning dashboard with the following features:

- 🔍 **Course Discovery:** Search courses and filter them by category and difficulty.
- 📚 **Course Enrollment:** Explore and enroll in available courses.
- 🎥 **Video Learning:** Access lecture videos and structured learning materials.
- 📝 **Study Notes:** Take notes while learning.
- 📊 **Progress Tracking:** Track lesson, module, and course completion.
- 🎯 **Study Planning:** Plan study sessions and set learning goals.
- 🏆 **Achievements:** Follow achievements and leaderboard standings.
- 📋 **Online Assessments:** Participate in timed quizzes and assessments.
- 📈 **Performance Reports:** Review released assessment results.
- 🎓 **Certificates:** Claim course completion certificates after completing all published lessons.
- 🔔 **Notifications:** Receive relevant course and platform updates.

## 2. Instructor Studio

Instructors get tools to create, manage, and monitor educational content.

- ➕ **Course Management:** Create, edit, and organize courses.
- 📖 **Module Management:** Organize courses into modules and lessons.
- 🎬 **Video Lessons:** Add video resources to lessons.
- 📂 **Learning Materials:** Upload and manage downloadable resources.
- 📝 **Quiz Creation:** Create assessments manually.
- 🤖 **AI Quiz Generation:** Generate multiple-choice question drafts from topics or uploaded materials.
- ✏️ **Question Review:** Edit, approve, or discard AI-generated questions individually.
- 👨‍🎓 **Student Monitoring:** Monitor student enrollment and learning progress.
- 📊 **Assessment Analytics:** Review assessment performance.
- 📢 **Announcements:** Share updates with enrolled students.

## 3. Administration

Administrators can manage platform operations and user activities.

- 👥 Manage student and instructor accounts.
- 📚 Manage courses and categories.
- 📝 Manage enrollments.
- 🔍 Review course submissions.
- 🤖 Review AI-generated educational content.
- 📊 Monitor platform analytics.
- 📢 Manage announcements.
- 📄 Access reports and administrative settings.

## 4. AI Study Tools

LearnSphere integrates AI-powered educational assistance to improve the learning experience.

| AI Tool | Functionality |
|---|---|
| Course Assistant | Answers questions using accessible course materials, saves conversations, and exports chats to PDF. |
| Topic Explanations | Explains concepts step by step with examples, formatted code, and highlighted takeaways. |
| Practice Questions | Allows students to select answers before revealing the correct answer and explanation. |
| Lecture Summaries | Generates study notes from lesson text or supported videos. |
| AI Quiz Generation | Creates multiple-choice question drafts from topics or uploaded learning materials. |

### 🎥 AI Video Analysis

The platform supports video-based learning assistance.

- Supports public YouTube videos.
- Supports accessible HTTPS video files where compatible.
- Processes long videos in consecutive sections before combining their notes.
- Uses Gemini model capabilities for video analysis.
- Handles model limits and quota errors.

**Important:** Video analysis depends on the accessibility of the video and the availability and quota of the configured Gemini model. If processing cannot be confirmed, the application reports the issue rather than replacing video analysis with an unrelated topic-based answer.

---

# 🛠️ Technology Stack

The platform uses modern frontend, backend, database, and AI technologies.

| Layer | Technology |
|---|---|
| Frontend | React 19 |
| Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router DOM |
| Icons | Lucide React |
| API Communication | Axios |
| Backend | Node.js |
| Framework | Express 5 |
| Database | MongoDB |
| ODM | Mongoose |
| Validation | Zod |
| Authentication | JWT Access and Refresh Tokens |
| Password Security | bcrypt |
| AI Integration | Google Gemini |
| Real-Time Communication | Socket.IO |
| File Storage | Cloudinary |
| Email Services | Nodemailer |
| API Documentation | OpenAPI and Swagger UI |
| Frontend Testing | Vitest and React Testing Library |
| Backend Testing | Jest |
| Code Quality | ESLint |
| CI/CD | GitHub Actions |

---

# 🏗️ System Architecture

LearnSphere follows a modular frontend-backend architecture.

```mermaid
flowchart TD
    A["Users: Student / Instructor / Admin"] --> B["React + TypeScript Frontend"]
    B --> C["Axios API Client"]
    C --> D["Express.js Backend"]
    D --> E["Authentication & Authorization"]
    D --> F["Controllers & Services"]
    F --> G[("MongoDB Atlas")]
    F --> H["Google Gemini AI"]
    F --> I["Cloudinary Storage"]
    F --> J["Nodemailer SMTP"]
    D --> K["Socket.IO"]
    K --> B
    G --> F
```

### Architecture Overview

- **Frontend:** Provides role-specific interfaces and learning experiences.
- **API Client:** Communicates with the backend using Axios.
- **Backend:** Handles API requests, validation, business logic, and authorization.
- **Database:** Stores users, courses, assessments, progress, and other application data.
- **AI Services:** Provide learning assistance, explanations, summaries, and quiz generation.
- **Cloudinary:** Manages supported media uploads.
- **Nodemailer:** Handles verification and password recovery emails.
- **Socket.IO:** Supports real-time communication and notifications.

---

# 🚀 Quick Start

Follow these steps to run LearnSphere locally.

## Prerequisites

Install the following:

- Node.js 22.13+ on the 22.x line or Node.js 24.x.
- npm.
- Git.
- MongoDB Atlas or a local MongoDB replica set.

**Important:** Quiz and reward operations use database transactions, so use a transaction-capable MongoDB deployment.

## 1. Clone the Repository

```bash
git clone https://github.com/iamrohit76/ai-learning-platform.git

cd ai-learning-platform
```

## 2. Backend Installation

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm ci
```

Create the environment file:

```bash
node -e "const fs = require('node:fs'); if (!fs.existsSync('.env')) fs.copyFileSync('.env.example', '.env')"
```

The command preserves an existing `.env` file.

## 3. Backend Environment Configuration

Open `backend/.env` and configure:

```env
NODE_ENV=development
PORT=5000

CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb://127.0.0.1:27017/learnai_dev?replicaSet=rs0

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
```

For MongoDB Atlas, replace the local database URL with your Atlas connection string and specify the database name.

Generate two independent JWT secrets:

```bash
node -e "for (let i = 0; i < 2; i++) console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the generated secrets into their respective environment variables.

Start the backend:

```bash
npm run dev
```

### Backend Health Check

Open:

http://localhost:5000/api/health

Expected response:

```json
{
  "success": true,
  "message": "AI Learning Platform API is running"
}
```

## 4. Frontend Installation

Open a new terminal from the project root:

```bash
cd frontend
```

Install dependencies:

```bash
npm ci
```

Create the frontend environment file:

```bash
node -e "const fs = require('node:fs'); if (!fs.existsSync('.env')) fs.copyFileSync('.env.example', '.env')"
```

Verify:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open LearnSphere:

http://localhost:5173

---

# ⚙️ Environment Configuration

Use the following example files as your configuration reference:

- `backend/.env.example`
- `frontend/.env.example`

## Backend Environment Variables

| Variable | Purpose |
|---|---|
| NODE_ENV | Application environment |
| PORT | Backend server port |
| CLIENT_URL | Frontend URL for CORS |
| MONGODB_URI | MongoDB connection string |
| JWT_ACCESS_SECRET | Access token signing secret |
| JWT_REFRESH_SECRET | Refresh token signing secret |
| SMTP_HOST | SMTP server hostname |
| SMTP_PORT | SMTP server port |
| SMTP_USER | SMTP username |
| SMTP_PASS | SMTP password or app password |
| EMAIL_FROM | Sender email address |
| GEMINI_API_KEY | Google Gemini API key |
| GEMINI_MODEL | Configured Gemini model |
| CLOUDINARY_CLOUD_NAME | Cloudinary cloud name |
| CLOUDINARY_API_KEY | Cloudinary API key |
| CLOUDINARY_API_SECRET | Cloudinary API secret |

## Frontend Environment Variables

| Variable | Purpose |
|---|---|
| VITE_API_BASE_URL | Backend API base URL |

<details>
<summary><strong>🔐 Security Guidelines</strong></summary>

- Keep all credentials inside environment files.
- Never commit `.env` files to GitHub.
- Never expose backend secrets in frontend code.
- Do not share database connection strings.
- Use different JWT secrets for access and refresh tokens.
- Use secure production environment variables.
- Rotate credentials if they are accidentally exposed.

Remember that Vite exposes `VITE_*` environment variables to browser code. Never store secret API keys in frontend environment variables.

</details>

---

# 👨‍💻 Demo Accounts

For a local walkthrough without configuring email delivery, use a dedicated development database.

Add these settings to your untracked `backend/.env`:

```env
NODE_ENV=development
ALLOW_DEMO_SEED=true
DEMO_DB_NAME=learnai_dev
DEMO_PASSWORD=
```

Choose a local demo password of at least 12 characters.

## Seed Demo Data

Run these commands from the `backend/` directory.

First seed the course catalog:

```bash
npm run seed:catalog
```

Then create sample enrollments:

```bash
npm run seed:enrollments
```

## Demo Login Accounts

| Role | Email |
|---|---|
| Student | aarav.student@learnai.demo |
| Student | sophia.student@learnai.demo |
| Student | liam.student@learnai.demo |
| Instructor | elena.instructor@learnai.demo |
| Instructor | marcus.instructor@learnai.demo |

Use the `DEMO_PASSWORD` configured in your backend environment.

Additional sample data can be created using:

```bash
npm run seed:demo
```

<details>
<summary><strong>Database Safeguards and Local Administrator Setup</strong></summary>

### Demo Database Safeguards

The demo scripts verify that `DEMO_DB_NAME` matches the connected database.

For a development database without a recognized development, demo, or test name, set:

```env
DEMO_DB_CONFIRM_NAME=your_exact_database_name
```

Production-like database names are rejected.

### Create a Local Administrator

Set these values in `backend/.env`:

```env
NODE_ENV=development
ADMIN_SEED_ENABLED=true
ADMIN_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

Choose a separate administrator password of at least 12 characters.

Run from the backend directory:

```bash
npm run seed:admin
```

After creating the administrator:

- Disable `ADMIN_SEED_ENABLED`.
- Remove the temporary seed password.
- Keep administrator credentials private.

</details>

**Important:** Disable `ALLOW_DEMO_SEED` after completing local testing.

---

# 🧪 Testing

LearnSphere includes frontend and backend testing tools.

Run the following commands from the specified directories.

## Frontend Testing

Navigate to `frontend/`:

| Command | Purpose |
|---|---|
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest and React Testing Library tests |
| `npm run build` | Type-check and generate production build |
| `npm run dev` | Start development server |

## Backend Testing

Navigate to `backend/`:

| Command | Purpose |
|---|---|
| `npm test -- --runInBand` | Run Jest tests serially |
| `npm start` | Start the production API server |
| `npm run dev` | Start the development server |

## Continuous Integration

The frontend GitHub Actions workflow runs:

- ESLint.
- Frontend tests.
- Production build.

Workflow file:

`.github/workflows/frontend.yml`

[![Frontend checks](https://github.com/iamrohit76/ai-learning-platform/actions/workflows/frontend.yml/badge.svg)](https://github.com/iamrohit76/ai-learning-platform/actions/workflows/frontend.yml)

---

# 📁 Project Structure

```text
ai-learning-platform/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Shared UI and portal layouts
│   │   │
│   │   ├── hooks/
│   │   │   └── React hooks and realtime state
│   │   │
│   │   ├── pages/
│   │   │   └── Public, student, instructor, and admin screens
│   │   │
│   │   └── services/
│   │       └── API clients and session management
│   │
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   └── Express endpoints
│   │   │
│   │   ├── controllers/
│   │   │   └── Request and response handling
│   │   │
│   │   ├── services/
│   │   │   └── Business logic and integrations
│   │   │
│   │   ├── models/
│   │   │   └── Mongoose schemas
│   │   │
│   │   ├── middleware/
│   │   │   └── Authentication and error handling
│   │   │
│   │   ├── validators/
│   │   │   └── Request validation
│   │   │
│   │   ├── socket/
│   │   │   └── Realtime notifications
│   │   │
│   │   ├── scripts/
│   │   │   └── Development data and account setup
│   │   │
│   │   └── tests/
│   │       └── Backend tests
│   │
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── FOLDER_STRUCTURE.md
│   ├── ENVIRONMENT_SETUP.md
│   ├── API_DOCUMENTATION.md
│   ├── TESTING_GUIDE.md
│   ├── DEPLOYMENT_GUIDE.md
│   │
│   └── day28/
│       ├── dashboard.png
│       ├── courses.png
│       ├── lesson.png
│       ├── mobile.png
│       ├── progress.png
│       └── certificate.png
│
└── .github/
    └── workflows/
        └── frontend.yml
```

---

# 📚 API Documentation

LearnSphere uses OpenAPI and Swagger UI for API documentation.

Start the backend:

```bash
cd backend
npm run dev
```

Open Swagger UI:

http://localhost:5000/api-docs

Explore the available API endpoints, request schemas, response formats, and authentication requirements.

## Related Documentation

| Document | Description |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Application architecture |
| [Database Schema](docs/DATABASE_SCHEMA.md) | MongoDB collections and relationships |
| [Folder Structure](docs/FOLDER_STRUCTURE.md) | Project organization |
| [Environment Setup](docs/ENVIRONMENT_SETUP.md) | Configuration instructions |
| [API Documentation](docs/API_DOCUMENTATION.md) | API reference |
| [Testing Guide](docs/TESTING_GUIDE.md) | Testing instructions |
| [Deployment Guide](docs/DEPLOYMENT_GUIDE.md) | Deployment configuration |

---

# ☁️ Deployment

The intended deployment architecture is:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| File Storage | Cloudinary |
| AI Services | Google Gemini |

Before deployment:

1. Configure production environment variables.
2. Set the correct frontend API URL.
3. Configure backend CORS for the production frontend domain.
4. Configure MongoDB Atlas network access.
5. Configure SMTP email delivery.
6. Configure Cloudinary credentials.
7. Configure the Gemini API key and model.
8. Verify production build and backend startup.
9. Test authentication, file uploads and AI features.
10. Verify application security and database access.

For more details, see the [Deployment Guide](docs/DEPLOYMENT_GUIDE.md).

---

# 🎓 Learning Objectives

LearnSphere aims to provide a complete and interactive learning environment.

Students can:

- Learn through structured courses.
- Practice with quizzes and assessments.
- Receive AI-powered explanations.
- Track their learning progress.
- Improve their technical knowledge.
- Earn course completion certificates.

Instructors can:

- Create and manage courses.
- Organize lessons and materials.
- Generate AI-assisted assessments.
- Monitor student performance.

Administrators can:

- Manage platform users.
- Review educational content.
- Monitor overall platform activity.

---

# 📄 License

LearnSphere was developed for educational purposes.

This repository does not currently include a license file. All rights remain with their respective owners and contributors.

---

<p align="center">
  <strong>LearnSphere – Learn Smarter. Practice Better. Grow Faster.</strong>
</p>

<p align="center">
  Built with ❤️ using React, TypeScript, Node.js, Express and MongoDB.
</p>

<p align="center">
  <a href="#learnsphere">⬆ Back to Top</a>
</p>
