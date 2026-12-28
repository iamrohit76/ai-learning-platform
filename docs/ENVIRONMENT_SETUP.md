
# Environment Configuration Guide

This document explains the environment variables required to run LearnSphere.

## 1. Backend Environment Variables

File: `backend/.env`

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGODB_URI | MongoDB Atlas connection string |
| CLIENT_URL | Frontend application URL |
| JWT_ACCESS_SECRET | Access token signing secret |
| JWT_REFRESH_SECRET | Refresh token signing secret |
| GEMINI_API_KEY | Google Gemini API authentication |
| GEMINI_MODEL | Gemini model name (defaults to `gemini-3.5-flash-lite`) |
| SMTP_HOST | SMTP server hostname |
| SMTP_PORT | SMTP server port |
| SMTP_USER | SMTP email username |
| SMTP_PASS | SMTP app password |

## 2. Frontend Environment Variables

File: `frontend/.env`

| Variable | Purpose |
|---|---|
| VITE_API_BASE_URL | Backend API base URL |

Example:

VITE_API_BASE_URL=http://localhost:5000/api

## 3. Setup Instructions

1. Open the backend folder.
2. Copy `.env.example` to `.env`.
3. Configure the required backend variables.
4. Open the frontend folder.
5. Copy `.env.example` to `.env`.
6. Configure the frontend API URL.
7. Restart both development servers.

## 4. Security Guidelines

- Never upload `.env` files to GitHub.
- Never share database passwords.
- Never expose JWT secrets.
- Never expose SMTP app passwords.
- Never expose Gemini API keys.
- Use separate secrets for development and production.
- Rotate credentials immediately if exposed.
- Use environment variables for all sensitive configuration.

## 5. Production Configuration

For production deployment:

- Set NODE_ENV=production.
- Configure the production frontend URL.
- Use production MongoDB credentials.
- Generate independent JWT secrets.
- Configure production SMTP credentials.
- Store API keys securely in the deployment provider.
