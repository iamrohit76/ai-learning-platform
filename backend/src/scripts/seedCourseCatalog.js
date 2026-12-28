import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import { categorySeeds, courseSeeds, createLessonContent } from "./courseCatalogData.js";
import { connectForDemoSeed } from "./demoSeedSafety.js";

const instructors = [
  {
    name: "Dr. Elena Vance",
    email: "elena.instructor@learnai.demo",
    bio: "Full-stack software architect and educator focused on clear, practical engineering foundations.",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Prof. Marcus Chen",
    email: "marcus.instructor@learnai.demo",
    bio: "Computer science educator exploring data systems, programming languages, and applied AI.",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80",
  },
];

async function ensureInstructor(instructorSeed, passwordHash) {
  const instructor = await User.findOneAndUpdate(
    { email: instructorSeed.email },
    {
      $setOnInsert: {
        name: instructorSeed.name,
        email: instructorSeed.email,
        password: passwordHash,
        role: "instructor",
        isEmailVerified: true,
        accountStatus: "active",
        profile: { bio: instructorSeed.bio, avatar: instructorSeed.avatar },
      },
    },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  );

  if (instructor.role !== "instructor" || instructor.accountStatus !== "active") {
    throw new Error(
      `Demo instructor ${instructorSeed.email} already exists with an incompatible role or inactive status.`
    );
  }
  return instructor;
}

async function seedCourseCatalog() {
  const passwordHash = await connectForDemoSeed();
  const instructorsByEmail = new Map();
  for (const instructorSeed of instructors) {
    instructorsByEmail.set(
      instructorSeed.email,
      await ensureInstructor(instructorSeed, passwordHash)
    );
  }

  for (const category of categorySeeds) {
    await Category.updateOne(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true, runValidators: true }
    );
  }

  let newCourses = 0;
  let moduleCount = 0;
  let lessonCount = 0;

  for (const seed of courseSeeds) {
    const instructor = instructorsByEmail.get(seed.instructor);
    if (!instructor) throw new Error(`No demo instructor configured for ${seed.key}.`);
    const courseData = {
      seedKey: seed.key,
      title: seed.title,
      description: seed.description,
      instructor: instructor._id,
      category: seed.category,
      difficulty: seed.difficulty,
      duration: seed.duration,
      thumbnail: seed.thumbnail,
      learningObjectives: seed.objectives,
      prerequisites: seed.prerequisites,
      status: "published",
    };
    let course = await Course.findOne({ seedKey: seed.key });
    if (!course) {
      course = await Course.create(courseData);
      newCourses += 1;
    }

    for (const [moduleIndex, moduleSeed] of seed.modules.entries()) {
      const moduleOrder = moduleIndex + 1;
      let module = await Module.findOne({
        course: course._id,
        order: moduleOrder,
      });
      if (!module) {
        module = await Module.create({
          title: moduleSeed.title,
          description: moduleSeed.description,
          course: course._id,
          order: moduleOrder,
          isPublished: true,
        });
      }
      moduleCount += 1;

      for (const [lessonIndex, lessonSeed] of moduleSeed.lessons.entries()) {
        const lessonOrder = lessonIndex + 1;
        const existingLesson = await Lesson.findOne({
          module: module._id,
          order: lessonOrder,
        });
        if (!existingLesson) {
          await Lesson.create({
            title: lessonSeed.title,
            description: lessonSeed.description,
            content: createLessonContent({
              course: seed,
              module: moduleSeed,
              ...lessonSeed,
            }),
            module: module._id,
            duration: Math.max(
              15,
              Math.round(seed.duration / (seed.modules.length * moduleSeed.lessons.length))
            ),
            order: lessonOrder,
            isPublished: true,
          });
        }
        lessonCount += 1;
      }
    }
  }

  console.log(
    `Course catalogue ready: ${categorySeeds.length} categories, ${courseSeeds.length} courses (${newCourses} newly created), ${moduleCount} module positions, and ${lessonCount} lesson positions.`
  );
  console.log("Demo instructor accounts:");
  instructors.forEach(({ email }) => console.log(` - ${email} (password: DEMO_PASSWORD)`));
}

try {
  await seedCourseCatalog();
} catch (error) {
  console.error("Course catalogue seed failed:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
