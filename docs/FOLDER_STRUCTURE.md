
# AI Learning Platform – Folder Structure

## Root Directory

AI-Learning-Platform/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── socket/
│   │   ├── utils/
│   │   ├── tests/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
│
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_SCHEMA.md
│   ├── ENVIRONMENT_SETUP.md
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT_GUIDE.md
│   └── TESTING_GUIDE.md
│
├── .gitignore
└── README.md

## Frontend Folder Responsibilities

- components: Reusable UI components.
- pages: Application pages.
- services: API and Socket.IO communication.
- hooks: Custom React hooks.
- context: Shared application state.
- types: TypeScript interfaces and types.
- utils: Helper functions.
- assets: Images, icons, and static resources.

## Backend Folder Responsibilities

- config: Database and application configuration.
- controllers: Handle HTTP requests and responses.
- models: Mongoose database schemas.
- routes: API endpoint definitions.
- services: Business logic.
- middleware: Authentication, authorization, and error handling.
- validators: Zod validation schemas.
- socket: Socket.IO configuration and events.
- utils: Shared helper functions.
- tests: Automated backend tests.

## Documentation Folder

Contains API documentation, database schema, environment setup, architecture, deployment, and testing guides.

Note: This is the intended logical structure. Update it to match the actual folders and files in your repository.
