
# LearnSphere – Deployment Guide

## 1. Deployment Overview

The application uses the following deployment services:

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

## 2. MongoDB Atlas Setup

1. Open MongoDB Atlas.
2. Create or select a production cluster.
3. Create a database user.
4. Configure network access securely.
5. Copy the database connection string.
6. Add the connection string to the backend environment variables.

## 3. Backend Deployment on Render

1. Push the project to GitHub.
2. Open Render.
3. Create a new Web Service.
4. Connect your GitHub repository.
5. Set the backend root directory to `backend`.
6. Configure the build command:

   `npm install`

7. Configure the start command:

   `npm start`

8. Add all required backend environment variables.
9. Deploy the service.
10. Check the health endpoint:

   `/api/health`

## 4. Frontend Deployment on Vercel

1. Open Vercel.
2. Import your GitHub repository.
3. Set the frontend root directory to `frontend`.
4. Configure the build command:

   `npm run build`

5. Configure the output directory:

   `dist`

6. Add the environment variable:

   `VITE_API_BASE_URL=https://YOUR-BACKEND-DOMAIN/api`

7. Deploy the frontend.

## 5. Production Environment Configuration

Backend:
- NODE_ENV=production
- PORT (provided by the hosting platform)
- MONGODB_URI
- CLIENT_URL
- JWT_ACCESS_SECRET
- JWT_REFRESH_SECRET
- GEMINI_API_KEY
- GEMINI_MODEL (optional; defaults to `gemini-3.5-flash-lite`)
- SMTP_HOST
- SMTP_PORT
- SMTP_USER
- SMTP_PASS

Frontend:
- VITE_API_BASE_URL

Never commit real production credentials to GitHub.

## 6. Post-Deployment Testing

- [ ] Frontend opens successfully.
- [ ] Backend health endpoint responds.
- [ ] MongoDB connection works.
- [ ] User registration works.
- [ ] Email verification works.
- [ ] Login and logout work.
- [ ] Course listing works.
- [ ] Enrollment works.
- [ ] Lesson progress updates.
- [ ] Quiz submission works.
- [ ] AI features work.
- [ ] Socket.IO connection works.
- [ ] Password reset email works.

## 7. Production Security Checklist

- Use HTTPS.
- Configure CORS with the production frontend domain.
- Use strong independent JWT secrets.
- Keep environment variables private.
- Restrict database network access.
- Configure appropriate rate limits.
- Check application logs.
- Monitor API errors and server availability.
