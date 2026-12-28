# Day 27 • Authentication and onboarding

## Scope

All five screens, seven auth routes and three profile routes already existed. The changes reuse React Router, Axios, the existing layouts and password meter, JWTs, Mongoose, bcrypt, Socket.IO and Nodemailer. No project dependencies or endpoints were added.

| Request | Existing contract and updated behavior |
| --- | --- |
| POST /api/auth/register | Name, email, password and optional student or instructor role. Duplicates return 409. The response contains a public user and verificationSent. The UI shows inbox guidance or a delivery warning. |
| POST /api/auth/verify-email | A one-time token in the request body verifies an account within 24 hours. One atomic update consumes the link. The UI handles missing, invalid and expired links and selects instructor login where appropriate. |
| POST /api/auth/login | Email, password, role and rememberMe. An active unverified account with valid credentials and a missing or expired verification link gets a replacement email. An existing valid link remains usable. |
| POST /api/auth/refresh-token | The stored refresh token is exchanged for a new pair. Concurrent requests share one renewal per session. A late response cannot restore a session cleared during logout. Temporary network failures preserve the session. |
| POST /api/auth/logout | Existing best-effort refresh revocation plus local sign-out and socket cleanup. |
| POST /api/auth/forgot-password | Email only. The form blocks repeat submissions until edited. Unknown addresses and mail delivery failures receive the generic response. Failed delivery invalidates only that specific reset link. |
| POST /api/auth/reset-password | Token and newPassword. A link lasts 15 minutes. Reset invalidates the stored refresh token. Successful reset redirects to login. |
| GET and PATCH /api/users/profile | Existing authenticated profile read and update. |
| PATCH /api/users/change-password | Existing currentPassword and newPassword flow. A wrong current password no longer triggers session renewal. |

Login resumes a requested path within the signed-in user's portal or falls back to the appropriate student, instructor or admin dashboard. Missing or unrecognized role state goes to login. Backend middleware still checks authorization. Public instructor signup is existing behavior. Admin registration remains blocked.

## Security and operational limits

Access and refresh tokens still arrive in JSON. Normal sessions use sessionStorage. Remember me also writes to localStorage. JavaScript running on the origin can read these values. Do not log request bodies, bearer headers, mail links or storage contents. An HttpOnly cookie migration would require a coordinated server and client change. Renewal coordination is per browser tab. The existing backend stores one refresh hash per account. Logout or password reset invalidates refresh access, while issued access tokens can remain valid until expiry.

Verification and reset links now carry a single-use value in the fragment. The page clears it from the address bar. Older query links remain supported and may have already reached server logs. Reopen the original email if you reload the cleaned page. The backend must have working CLIENT_URL and SMTP configuration. Anyone using the previous development-only registration token response must switch to the mailbox workflow.

## Files

Created

- frontend/src/hooks/useEmailToken.ts
- frontend/src/services/passwordRules.ts
- frontend/tests/Onboarding.test.tsx
- frontend/tests/AuthSession.test.ts
- docs/DAY_27_AUTH.md

Modified

- backend/jest.config.js
- backend/src/controllers/auth.controller.js
- backend/src/services/auth.service.js
- backend/src/services/email.service.js
- backend/src/tests/authRbac.test.js
- frontend/src/components/ProtectedRoute.tsx
- frontend/src/components/auth/PasswordStrength.tsx
- frontend/src/pages/Login.tsx
- frontend/src/pages/Register.tsx
- frontend/src/pages/ForgotPassword.tsx
- frontend/src/pages/ResetPassword.tsx
- frontend/src/pages/VerifyEmail.tsx
- frontend/src/services/api.ts
- frontend/src/services/auth.service.ts
- frontend/tests/Register.test.tsx

## Verification

An isolated run mounted the actual auth and user routers on Express with temporary MongoDB and a loopback SMTP inbox. It passed 27 HTTP checks including registration, duplicate signup, verification and replay, login errors, account states, role restrictions, profile access, token expiry and renewal, logout, recovery, password reset and change. Both emails arrived locally. The run did not use production data, an external mailbox or the app-wide rate limiter. The temporary test tools are outside the project.
