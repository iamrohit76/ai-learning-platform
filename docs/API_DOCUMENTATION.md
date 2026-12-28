
# LearnSphere – API Documentation

## Base URL

http://localhost:5000/api

## Authentication

Protected endpoints require JWT authentication.

Header:

Authorization: Bearer YOUR_ACCESS_TOKEN

## 1. Authentication APIs

Base path: `/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | /register | Register user |
| POST | /verify-email | Verify email |
| POST | /login | Login |
| POST | /refresh-token | Refresh access token |
| POST | /logout | Logout |
| POST | /forgot-password | Request password reset |
| POST | /reset-password | Reset password |

Login accepts `email`, `password`, and the selected `role`. The optional
`rememberMe` boolean defaults to `false`; when `true`, refresh-token rotation
preserves a 30-day session. Authorization always uses the role returned by the
backend, not the role selected in the login form.

```json
{
  "email": "learner@example.com",
  "password": "your-password",
  "role": "student",
  "rememberMe": true
}
```

## 2. User APIs

Base path: `/users`

| Method | Endpoint | Description |
|---|---|---|
| GET | /profile | Get profile |
| PATCH | /profile | Update profile |
| PATCH | /change-password | Change password |

## 3. Course APIs

Base path: `/courses`

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Get courses |
| GET | /:id | Get course details |
| POST | / | Create course |
| PATCH | /:id | Update course |
| DELETE | /:id | Delete course |

## 4. Module APIs

Base path: `/modules`

| Method | Endpoint | Description |
|---|---|---|
| GET | /courses/:courseId | Get course modules |
| GET | /:id | Get module |
| POST | /courses/:courseId | Create module |
| PATCH | /:id | Update module |
| DELETE | /:id | Delete module |

## 5. Lesson APIs

Base path: `/lessons`

| Method | Endpoint | Description |
|---|---|---|
| GET | /modules/:moduleId | Get module lessons |
| GET | /:id | Get lesson |
| POST | /modules/:moduleId | Create lesson |
| PATCH | /:id | Update lesson |
| DELETE | /:id | Delete lesson |

## 6. Enrollment APIs

Base path: `/enrollments`

| Method | Endpoint | Description |
|---|---|---|
| POST | / | Enroll in course |
| GET | /my-courses | Get enrolled courses |
| GET | /check/:courseId | Check enrollment |

## 7. Progress APIs

Base path: `/progress`

| Method | Endpoint | Description |
|---|---|---|
| POST | /lessons/:lessonId/complete | Complete lesson |
| GET | /courses/:courseId | Get course progress |
| GET | /courses/:courseId/lessons | Get lesson progress |

## 8. Quiz Management APIs

Base path: `/quizzes`

| Method | Endpoint | Description |
|---|---|---|
| POST | / | Create quiz |
| GET | / | Get quizzes (supports page, limit, search, status, and courseId filters) |
| GET | /:id | Get quiz details |
| PATCH | /:id | Update quiz |
| PATCH | /:id/status | Update quiz status |
| POST | /:id/questions | Add approved AI questions |
| DELETE | /:id | Delete quiz |

## 9. Student Quiz APIs

Base path: `/student/quizzes`

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Get published quizzes |
| GET | /history | Get the authenticated student's attempt history |
| POST | /:quizId/start | Start or resume a quiz |
| GET | /attempts/:attemptId | Resume an owned in-progress attempt |
| PUT | /attempts/:attemptId/answers | Save or update an answer |
| POST | /attempts/:attemptId/submit | Submit quiz |
| GET | /attempts/:attemptId/result | Get the authenticated student's released result |

## 10. AI APIs

Base path: `/ai`

| Method | Endpoint | Description |
|---|---|---|
| POST | /summarize | Generate summary |
| POST | /explain | Explain topic |
| POST | /generate-questions | Generate questions |
| POST | /ask-course-question | Ask course question |
| POST | /conversations | Create conversation |
| GET | /conversations | Get conversations |
| GET | /conversations/:id | Get conversation |
| PATCH | /conversations/:id/archive | Archive conversation |
| POST | /conversations/:id/messages | Send AI message |

## 11. Notification APIs

Base path: `/notifications`

| Method | Endpoint | Description |
|---|---|---|
| POST | / | Create notification |
| GET | / | Get notifications |
| PATCH | /read-all | Mark all as read |
| PATCH | /:id/read | Mark notification as read |
| DELETE | /:id | Delete notification |

## 12. Announcement APIs

Base path: `/announcements`

| Method | Endpoint | Description |
|---|---|---|
| POST | / | Create announcement |
| GET | / | Get instructor announcements |
| PATCH | /:id | Update announcement |
| PATCH | /:id/status | Update announcement status |
| GET | /course/:courseId | Get course announcements |

## 13. Material APIs

Base path: `/materials`

| Method | Endpoint | Description |
|---|---|---|
| POST | / | Upload material |
| GET | /course/:courseId | Get course materials |
| DELETE | /:id | Delete material |

## Health Check

GET `/health`

## Swagger Documentation

http://localhost:5000/api-docs
