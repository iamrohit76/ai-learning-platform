import "dotenv/config";
import mongoose from "mongoose";
import { connectForDemoSeed } from "./demoSeedSafety.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Announcement from "../models/Announcement.js";
import Report from "../models/Report.js";
import AIQuestionDraft from "../models/AIQuestionDraft.js";
import LearningMaterial from "../models/LearningMaterial.js";

const seedDemo = async () => {
  const demoPassword = await connectForDemoSeed();
  console.log("Connected to MongoDB for demo seeding...");

  // 1. Categories
  const categorySeeds = [
    {
      name: "Web Development",
      slug: "web-development",
      description: "Full-stack React, TypeScript, Node.js, and modern web architecture.",
      image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Artificial Intelligence",
      slug: "artificial-intelligence",
      description: "Machine learning, LLM applications, and prompt engineering.",
      image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Data Science",
      slug: "data-science",
      description: "Python data analysis, statistics, and visualization.",
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
    },
    {
      name: "Cloud & DevOps",
      slug: "cloud-devops",
      description: "Docker, Kubernetes, CI/CD pipelines, and cloud infrastructure.",
      image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80",
    },
  ];

  for (const cat of categorySeeds) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }

  // 2. Instructors & Students
  const upsertUser = async ({ name, email, role, bio, avatar }) => {
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== role) {
        throw new Error(`Demo account ${email} already exists with a different role.`);
      }
      return existing;
    }
    return User.create({
      name,
      email,
      password: demoPassword,
      role,
      isEmailVerified: true,
      accountStatus: "active",
      profile: { bio, avatar },
    });
  };

  const [inst1, inst2, stu1, stu2, stu3] = await Promise.all([
    upsertUser({
      name: "Dr. Elena Vance",
      email: "elena.instructor@learnai.demo",
      role: "instructor",
      bio: "Principal Full-Stack Architect & Educator with 12+ years building distributed web platforms.",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    }),
    upsertUser({
      name: "Prof. Marcus Chen",
      email: "marcus.instructor@learnai.demo",
      role: "instructor",
      bio: "AI researcher focusing on applied NLP, retrieval-augmented generation, and educational technology.",
      avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80",
    }),
    upsertUser({
      name: "Aarav Sharma",
      email: "aarav.student@learnai.demo",
      role: "student",
      bio: "Computer Science undergraduate exploring full-stack engineering and AI.",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    }),
    upsertUser({
      name: "Sophia Martinez",
      email: "sophia.student@learnai.demo",
      role: "student",
      bio: "Data analyst transitioning into machine learning engineering.",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
    }),
    upsertUser({
      name: "Liam O'Connor",
      email: "liam.student@learnai.demo",
      role: "student",
      bio: "Backend developer sharpening cloud and TypeScript skills.",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    }),
  ]);

  // 3. Courses (published + pending for admin approval queue)
  const ensureCourse = async (data) => {
    const existing = await Course.findOne({ title: data.title });
    if (existing) return existing;
    return Course.create(data);
  };

  const course1 = await ensureCourse({
    title: "Modern TypeScript & React Engineering",
    description:
      "Master type-safe React 19 patterns, state management, REST API integration, and scalable component architecture.",
    instructor: inst1._id,
    category: "Web Development",
    difficulty: "intermediate",
    duration: 240,
    status: "published",
    thumbnail:
      "https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=900&q=80",
  });

  const course2 = await ensureCourse({
    title: "Applied LLM & RAG Systems",
    description:
      "Design grounded AI assistants with document chunking, structured JSON outputs, and evaluation pipelines.",
    instructor: inst2._id,
    category: "Artificial Intelligence",
    difficulty: "advanced",
    duration: 180,
    status: "published",
    thumbnail:
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=900&q=80",
  });

  const coursePending = await ensureCourse({
    title: "Kubernetes & Production Cloud Patterns",
    description:
      "Hands-on deployment of containerized microservices with health checks, rolling updates, and observability.",
    instructor: inst1._id,
    category: "Cloud & DevOps",
    difficulty: "intermediate",
    duration: 150,
    status: "pending",
    thumbnail:
      "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=900&q=80",
    review: {
      submittedAt: new Date(),
      history: [
        {
          action: "submitted",
          previousStatus: "draft",
          newStatus: "pending",
          reviewedBy: inst1._id,
          reviewedAt: new Date(),
        },
      ],
    },
  });

  // 4. Modules & Lessons for published courses
  const ensureModuleAndLessons = async (courseDoc, modTitle, lessonSpecs) => {
    let mod = await Module.findOne({ course: courseDoc._id, order: 1 });
    if (!mod) {
      mod = await Module.create({
        title: modTitle,
        description: `Core foundations for ${courseDoc.title}.`,
        course: courseDoc._id,
        order: 1,
        isPublished: true,
      });
    }
    const createdLessons = [];
    for (let i = 0; i < lessonSpecs.length; i++) {
      const spec = lessonSpecs[i];
      let les = await Lesson.findOne({ module: mod._id, order: i + 1 });
      if (!les) {
        les = await Lesson.create({
          title: spec.title,
          description: spec.description,
          content: spec.content,
          module: mod._id,
          duration: spec.duration,
          order: i + 1,
          isPublished: true,
        });
      }
      createdLessons.push(les);
    }
    return { mod, lessons: createdLessons };
  };

  await ensureModuleAndLessons(
    course1,
    "Type-Safe Component Architecture",
    [
      {
        title: "Discriminated Unions & Props Design",
        description: "Build self-documenting React component APIs with TypeScript.",
        content:
          "Discriminated unions allow React components to enforce mutually exclusive prop combinations at compile time. By pairing a literal `mode` or `variant` field with specific payload shapes, invalid UI states become impossible to express.",
        duration: 25,
      },
      {
        title: "Async Data Fetching & Abort Safety",
        description: "Prevent race conditions and stale closures in hooks.",
        content:
          "When fetching API data inside useEffect, always guard state updates with a cleanup flag or AbortController. This prevents stale responses from overwriting newer user filter selections.",
        duration: 30,
      },
    ]
  );

  await ensureModuleAndLessons(course2, "Grounding & Structured Outputs", [
    {
      title: "Preventing Hallucinations with Context Grounding",
      description: "Constrain LLM answers strictly to verified course materials.",
      content:
        "Context grounding instructs the language model to treat supplied reference text as the sole source of truth and explicitly state when information is missing rather than fabricating plausible details.",
      duration: 35,
    },
  ]);

  // 5. Learning Material & AI Draft (for AI Content Review & Instructor Drafts)
  let mat = await LearningMaterial.findOne({ course: course2._id });
  if (!mat) {
    mat = await LearningMaterial.create({
      title: "Grounding & RAG Reference Notes",
      description: "Extracted lecture notes for AI quiz generation.",
      course: course2._id,
      uploadedBy: inst2._id,
      fileUrl: "https://example.com/demo/rag-notes.txt",
      publicId: "demo/rag-notes",
      fileName: "rag-notes.txt",
      fileType: "txt",
      fileSize: 2048,
      extractedText:
        "Retrieval-Augmented Generation (RAG) combines vector search with language models so answers stay grounded in verified documents. Structured outputs enforce JSON schemas.",
      isPublished: true,
    });
  }

  const existingDraft = await AIQuestionDraft.findOne({ course: course2._id });
  if (!existingDraft) {
    await AIQuestionDraft.create({
      instructor: inst2._id,
      material: mat._id,
      course: course2._id,
      topic: "RAG Grounding",
      difficulty: "medium",
      questions: [
        {
          questionText: "Why does RAG pair retrieval with generation?",
          questionType: "mcq",
          options: [
            { text: "To ground answers in verified source documents" },
            { text: "To increase random creativity" },
            { text: "To disable schema validation" },
            { text: "To remove all prompts" },
          ],
          correctOptionIndex: 0,
          marks: 1,
          explanation: "RAG supplies verified context so models answer accurately without fabricating facts.",
          status: "approved",
        },
      ],
      adminReview: {
        status: "pending_admin",
        history: [],
      },
    });
  }

  // 6. Quiz, Questions & Attempt
  let quiz = await Quiz.findOne({ title: "TypeScript & React Assessment" });
  if (!quiz) {
    quiz = await Quiz.create({
      title: "TypeScript & React Assessment",
      description: "Verify your understanding of TypeScript props and async React hooks.",
      course: course1._id,
      instructor: inst1._id,
      duration: 20,
      totalMarks: 2,
      passingMarks: 1,
      status: "published",
      showResultImmediately: true,
    });

    const q1 = await Question.create({
      quiz: quiz._id,
      questionText: "What do discriminated unions help prevent in React components?",
      topic: "TypeScript Props",
      questionType: "mcq",
      options: [
        { text: "Invalid combinations of mutually exclusive props" },
        { text: "CSS bundle compilation" },
        { text: "HTTP status codes" },
        { text: "Database indexing" },
      ],
      correctOptionIndex: 0,
      marks: 1,
      explanation: "Discriminated unions let TypeScript reject invalid prop combinations at compile time.",
      order: 1,
    });

    const q2 = await Question.create({
      quiz: quiz._id,
      questionText: "Why use an AbortController or cleanup flag inside useEffect?",
      topic: "Async Hooks",
      questionType: "mcq",
      options: [
        { text: "To prevent stale async responses from overwriting newer state" },
        { text: "To disable React strict mode" },
        { text: "To bypass CORS headers" },
        { text: "To increase font size" },
      ],
      correctOptionIndex: 0,
      marks: 1,
      explanation: "Cleanup flags prevent race conditions when dependencies change mid-request.",
      order: 2,
    });

    await QuizAttempt.create({
      quiz: quiz._id,
      student: stu1._id,
      startedAt: new Date(Date.now() - 10 * 60 * 1000),
      submittedAt: new Date(Date.now() - 5 * 60 * 1000),
      status: "evaluated",
      questionOrder: [q1._id, q2._id],
      answers: [
        { question: q1._id, selectedOptionIndex: 0 },
        { question: q2._id, selectedOptionIndex: 0 },
      ],
      obtainedMarks: 2,
      totalMarks: 2,
      percentage: 100,
      isPassed: true,
    });
  }

  // 7. Announcement & Sample Report
  const announcementTitle = "Welcome to the Spring Term on LearnSphere";
  const existingAnnouncement = await Announcement.findOne({
    message: "New TypeScript and AI Engineering modules are now live. Check your study planner to stay on track!",
  });
  if (existingAnnouncement) {
    if (existingAnnouncement.title !== announcementTitle) {
      existingAnnouncement.title = announcementTitle;
      await existingAnnouncement.save();
    }
  } else {
    await Announcement.create({
      title: announcementTitle,
      message: "New TypeScript and AI Engineering modules are now live. Check your study planner to stay on track!",
      targetAudience: "everyone",
      instructor: inst1._id,
      status: "published",
      publishedAt: new Date(),
    });
  }

  const existingReport = await Report.findOne({ targetId: coursePending._id });
  if (!existingReport) {
    await Report.create({
      targetType: "course",
      targetId: coursePending._id,
      targetTitle: coursePending.title,
      course: coursePending._id,
      reportedBy: stu2._id,
      reason: "broken_content",
      description: "Demo moderation report: please verify module syllabus before publishing.",
      priority: "medium",
      status: "open",
      history: [
        {
          action: "Report submitted",
          status: "open",
          resolutionAction: "none",
          note: "Initial demo report",
          performedBy: stu2._id,
          performedAt: new Date(),
        },
      ],
    });
  }

  console.log("Demo data seeded successfully!");
  console.log("Demo accounts (password: DEMO_PASSWORD):");
  console.log(" - Instructor: elena.instructor@learnai.demo");
  console.log(" - Instructor: marcus.instructor@learnai.demo");
  console.log(" - Student:    aarav.student@learnai.demo");
  console.log(" - Student:    sophia.student@learnai.demo");
  console.log(" - Student:    liam.student@learnai.demo");
};

try {
  await seedDemo();
} catch (error) {
  console.error("Demo seed failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
