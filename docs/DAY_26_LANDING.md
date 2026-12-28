# Day 26 • LearnSphere landing page

## Scope

The existing page at `/` remains the entry point. The student, instructor and admin portals, authentication logic, AI provider and enrollment flow are unchanged.

| Area | Work completed |
| --- | --- |
| Navigation | Retained the fixed navbar, brand and mobile menu. Added active-section tracking and links for Home, Explore Courses, Features, About Us and Contact Us. An existing signed-in session takes the user to their own dashboard. |
| Hero | Kept the original headline, lazy chart and product previews. The secondary action opens course discovery. |
| Discovery | Added title search with a 300 ms debounce, category filtering, course descriptions, thumbnails with fallback, instructor names, levels and minutes. Three cards appear initially. View all switches to 12 per page. Guests can expand details and sign in. Students can open the course itself. |
| Statistics | Counts published courses, registered student and instructor accounts, and completed enrollments. Course completions count learners finishing courses, not unique course titles. |
| Features | Reused AI, assessment and progress cards. Added management, personalization, notifications, materials, instructors, performance and certificate availability. Links respect portal roles. |
| AI and instructor sections | Reused the existing product illustrations. The student action opens the assistant or login. Instructor sign-in selects the instructor portal. |
| Learning journey | The existing three panels cover registration, exploration, enrollment, lessons, practice, progress and completion. Certificates are explicitly unavailable. |
| Analytics and final action | Kept illustrative charts separate from real statistics. Added catalog access and a dashboard option for signed-in users. |
| About and testimonials | Added mission and vision cards and an empty review state. No review source was found. |
| FAQ | Retained the accordion and expanded registration, enrollment, progress, assessment, certificate and instructor guidance. |
| Contact and footer | Uses the repository origin as the project link. Added privacy and terms disclosures, FAQ, courses, account links and back-to-top navigation. |

## API and routes

The existing Axios client uses the configured API base. Both read-only routes use the existing course router. All other course routes still pass through authentication.

- `GET /api/courses/public/catalog` accepts optional literal title search, category, page and limit (maximum 24). Returns `data[]` and `pagination`. Only published metadata and the instructor name are selected. No instructor email, private learning material or review history is included.
- `GET /api/courses/public/overview` returns `data.categories`, `courses`, `students`, `instructors` and `completions`. Categories come from published courses. The response has a 60-second cache lifetime.

Public destinations include `/`, `/login`, `/login?portal=instructor`, `/login?portal=admin`, `/register` and `/forgot-password`. Anchors include `#home`, `#courses`, `#features`, `#students`, `#instructors`, `#how-it-works`, `#about`, `#plans`, `#faq`, `#contact`, `#privacy` and `#terms`.

| Portal | Existing routes used |
| --- | --- |
| Student | `/student/dashboard`, `/student/courses`, `/student/courses/:courseId`, `/student/ai-assistant`, `/student/quizzes`, `/student/progress`, `/student/study-planner`, `/student/notifications` |
| Instructor | `/instructor/dashboard`, `/instructor/courses`, `/instructor/materials`, `/instructor/performance`, `/instructor/notifications` |
| Admin | `/admin/dashboard`, `/admin/courses`, `/admin/instructors`, `/admin/analytics`, `/admin/notifications` |

## Files

Created for this change

- `backend/src/controllers/publicCatalog.controller.js`
- `backend/src/services/publicCatalog.service.js`
- `backend/src/tests/publicCatalog.test.js`
- `frontend/src/components/PublicCatalog.tsx`
- `frontend/src/components/LandingSections.tsx`
- `frontend/src/services/publicCatalog.ts`
- `frontend/tests/Landing.test.tsx`
- `docs/DAY_26_LANDING.md`

Modified existing workspace files

- `backend/src/routes/course.routes.js`
- `frontend/src/App.tsx`
- `frontend/src/pages/Landing.tsx`
- `frontend/src/pages/Landing.css`

## Verification and limitations

- Production build and ESLint passed. Vite reported a bundle-size warning for the main entry.
- All 15 frontend tests passed. The new tests exercise guest and role links, menu interaction, loading, failure, retry and empty states.
- Used the running Vite server on port 5173 and backend on port 5000. Edge checks covered widths of 320, 375, 390, 768, 840, 1024 and 1440 pixels. The catalog uses one, two and three columns. The mobile menu scrolls on short screens. Checked anchor destinations, active links, mobile login, registration, accordion, guest course preview, category selection, empty searches, filter reset and both pages of 17 published courses. Signed-in role links were tested in components, without live account credentials.
- A live invalid catalog query returned 400. The private course list returned 401 without credentials. All five public catalog tests passed. Across five targeted backend suites, 17 of 18 tests passed. The existing authRbac test expects instructor signup to be blocked, while the existing registration form, schema and service support it. The test run used inline Jest configuration because of a stray trailing letter in the existing Jest config.
- No genuine ratings, testimonials, certificate issuer, dedicated public contact address or approved policy documents were available. Confirm that the repository is accessible to visitors and review the privacy and terms copy before publication.
