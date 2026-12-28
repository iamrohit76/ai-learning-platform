import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Enrollment from "../models/Enrollment.js";
import Progress from "../models/Progress.js";
import { connectForDemoSeed } from "./demoSeedSafety.js";

const students = [
  {
    name: "Aarav Sharma",
    email: "aarav.student@learnai.demo",
    bio: "Computer science undergraduate exploring full-stack engineering and AI.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Sophia Martinez",
    email: "sophia.student@learnai.demo",
    bio: "Data analyst transitioning into machine learning engineering.",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Liam O'Connor",
    email: "liam.student@learnai.demo",
    bio: "Backend developer sharpening cloud and programming skills.",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
  },
];

async function ensureStudent(studentSeed, passwordHash) {
  const student = await User.findOneAndUpdate(
    { email: studentSeed.email },
    {
      $setOnInsert: {
        name: studentSeed.name,
        email: studentSeed.email,
        password: passwordHash,
        role: "student",
        isEmailVerified: true,
        accountStatus: "active",
        profile: { bio: studentSeed.bio, avatar: studentSeed.avatar },
      },
    },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  );
  if (student.role !== "student" || student.accountStatus !== "active") {
    throw new Error(
      `Demo student ${studentSeed.email} already exists with an incompatible role or inactive status.`
    );
  }
  return student;
}

async function ensureEnrollment(student, course, status) {
  return Enrollment.findOneAndUpdate(
    { student: student._id, course: course._id },
    { $setOnInsert: { student: student._id, course: course._id, status } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  );
}

async function seedSampleEnrollments() {
  const passwordHash = await connectForDemoSeed();
  const [webCourse, reactCourse, pythonCourse] = await Promise.all([
    Course.findOne({ title: "Complete HTML, CSS and JavaScript", status: "published" }),
    Course.findOne({ title: "React.js from Beginner to Advanced", status: "published" }),
    Course.findOne({ title: "Python Programming for Beginners", status: "published" }),
  ]);
  if (!webCourse || !reactCourse || !pythonCourse) {
    throw new Error("Seed the published course catalogue before sample enrollments.");
  }

  const studentsByEmail = new Map();
  for (const studentSeed of students) {
    studentsByEmail.set(
      studentSeed.email,
      await ensureStudent(studentSeed, passwordHash)
    );
  }

  const enrollmentSpecs = [
    { student: studentsByEmail.get("aarav.student@learnai.demo"), course: webCourse, status: "active" },
    { student: studentsByEmail.get("aarav.student@learnai.demo"), course: reactCourse, status: "active" },
    { student: studentsByEmail.get("sophia.student@learnai.demo"), course: webCourse, status: "completed" },
    { student: studentsByEmail.get("liam.student@learnai.demo"), course: pythonCourse, status: "active" },
  ];

  for (const spec of enrollmentSpecs) {
    const enrollment = await ensureEnrollment(spec.student, spec.course, spec.status);
    if (enrollment.status !== "completed") continue;

    const modules = await Module.find({
      course: spec.course._id,
      isPublished: true,
    })
      .select("_id")
      .lean();
    const lessons = modules.length
      ? await Lesson.find({
          module: { $in: modules.map((item) => item._id) },
          isPublished: true,
        })
          .select("_id module")
          .lean()
      : [];
    for (const lesson of lessons) {
      await Progress.updateOne(
        { student: spec.student._id, lesson: lesson._id },
        {
          $setOnInsert: {
            student: spec.student._id,
            course: spec.course._id,
            module: lesson.module,
            lesson: lesson._id,
            isCompleted: true,
            completedAt: new Date(),
            lastAccessedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }
  }

  console.log(
    `Sample enrollment data ready: ${students.length} demo students and ${enrollmentSpecs.length} enrollment records (existing records were preserved).`
  );
  console.log("Demo student accounts:");
  students.forEach(({ email }) => console.log(` - ${email} (password: DEMO_PASSWORD)`));
}

try {
  await seedSampleEnrollments();
} catch (error) {
  console.error("Sample enrollment seed failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
