# Day 28 — Student learning

## Scope

Reused the existing authenticated student shell, course search, details, enrollment, lesson player, assessments, notifications, profile, study planner and Gemini assistant. Existing student routes and Axios clients remain in use. Screenshots use temporary test accounts and course records in an isolated MongoDB replica set. No demo records were added to the application.

## Changes by file

Under `frontend/src/`

- New `pages/StudentCertificates.tsx` contains StudentCertificates and CertificateView. Students can claim an eligible certificate, view its ID and issue date and use the browser print dialog to save a PDF.
- `App.tsx` and `components/layout/StudentLayout.tsx` register the protected certificates route and connect student navigation to certificates and the existing study planner.
- `pages/Dashboard.tsx` adds overall progress, recent activity links and certificate access.
- `pages/MyCourses.tsx` adds category filtering, sorting, details, resume, retry and thumbnail fallback. `pages/CourseLearning.tsx` resumes the latest accessed lesson.
- `pages/StudentProgress.tsx` shows completed modules and remaining lessons. `services/enrollment.service.ts` and `services/progress.service.ts` cover progress and certificate data.
- `pages/StudentQuizzes.tsx`, `pages/StudentQuizInstructions.tsx` and `services/studentQuiz.service.ts` paginate available assessments and history, support retry, respect result visibility and load direct quiz links beyond the first page.
- `pages/Landing.tsx` and `components/LandingSections.tsx` update certificate guidance.

Under `backend/src/`

- New `controllers/certificate.controller.js`, `services/certificate.service.js` and `tests/certificate.test.js`. Updated `routes/progress.routes.js` adds student-only POST /api/progress/courses/:courseId/certificate. A claim requires the student's enrollment in a published course and completion of all published lessons. Concurrent claims read the same stored record.
- `models/Enrollment.js` adds an optional embedded certificate with a unique sparse ID index, issue date, status, student name and course title. Existing records need no backfill. Ensure the new index is deployed if automatic index creation is disabled.
- `services/progress.service.js` and `tests/studentProgressDashboard.test.js` extend GET /api/progress/dashboard with certificate data and module completion. Empty modules do not count as completed.
- `controllers/studentQuiz.controller.js` and `services/studentQuiz.service.js` add optional quizId to GET /api/student/quizzes with existing access checks. Submission and GET /api/student/quizzes/history respect the attempt's result visibility setting.

## Verification

- Vite dev server started on an isolated port. Production build and ESLint passed. Vite flagged the main bundle above 500 kB.
- Frontend 23 tests passed. Backend 92 tests passed plus 3 new certificate tests run separately.
- Local Express and MongoDB workflow exercised /api/auth/login, /api/search, /api/courses/:id, /api/enrollments, /api/enrollments/my-courses, /api/lessons/:id, /api/progress/lessons/:id/complete and dashboard. Progress changed from 50% to 100% and completed modules from zero to one. Checked unauthenticated access, duplicate enrollment, missing enrollment, incomplete claims and concurrent certificate claims.
- Exercised quiz list, start, answer save, submit, result, history, ID filter and hidden score handling. Read and marked a notification via /api/notifications and /api/notifications/:id/read, updated /api/users/profile and accessed /api/ai/conversations.
- Edge captures at desktop, tablet and mobile widths. [Dashboard](day28/dashboard.png) · [My Courses](day28/courses.png) · [Lesson](day28/lesson.png) · [Progress](day28/progress.png) · [Certificates](day28/certificates.png) · [Certificate preview](day28/certificate.png) · [Mobile](day28/mobile.png)

## Limits

Public certificate verification is unavailable. PDF saving uses the browser print dialog and the final saved file was not checked. Live Gemini generation, cloud uploads and production deployment were not tested. Browser checks covered the captured views. API checks were run separately from the UI.
