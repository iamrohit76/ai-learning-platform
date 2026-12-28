
# LearnSphere – Database Schema

Database: MongoDB

ODM: Mongoose

## Collections

| Collection | Purpose |
|---|---|
| users | Stores user accounts and profiles |
| courses | Stores course information |
| modules | Stores course modules |
| lessons | Stores lesson content |
| materials | Stores uploaded learning materials |
| enrollments | Stores student course enrollments |
| progress | Tracks student learning progress |
| quizzes | Stores quiz information |
| questions | Stores quiz questions |
| quizattempts | Stores student quiz attempts |
| notifications | Stores user notifications |
| announcements | Stores course announcements |
| aiconversations | Stores AI conversations |
| aigenerations | Stores AI-generated content |
| emaillogs | Stores email delivery logs |

## Main Relationships

### User and Course
- One instructor can create multiple courses.
- Each course belongs to an instructor.

### Course and Module
- One course can contain multiple modules.
- Each module belongs to one course.

### Module and Lesson
- One module can contain multiple lessons.
- Each lesson belongs to one module.

### Student and Enrollment
- A student can enroll in multiple courses.
- Each enrollment references one student and one course.

### Student and Progress
- Progress records track lesson completion.
- Each progress record references a student, course, module and lesson.

### Quiz and Question
- One quiz can contain multiple questions.
- Each question belongs to one quiz.

### Quiz and QuizAttempt
- A student can have multiple quiz attempts.
- Each attempt references one quiz and one student.
- Quiz settings include instructor instructions, optional attempt limits, and optional XP/points rewards.
- Each attempt snapshots its deadline, scoring settings, question order and question content.
- Evaluated attempts retain immutable question-level answers and explanations.

## Important Indexes

### User
- Unique email index.

### Course
- status + createdAt
- instructor + status

### Module
- course + order (unique)

### Lesson
- module + order (unique)

### Enrollment
- student + course (unique)

### Progress
- student + lesson (unique)
- student + course

### Quiz
- instructor + createdAt
- course + status

### Question
- quiz + order (unique)

### QuizAttempt
- student + quiz + createdAt
- student + quiz (unique while status is `in_progress`)

## Data Integrity

- Mongoose schemas enforce field validation.
- Zod validates incoming API data.
- Unique indexes prevent duplicate records where configured.
- ObjectId references connect related collections.
