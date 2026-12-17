
import Course from "../models/Course.js";

// Create a new course
export const createCourse = async (courseData, instructorId) => {
  const course = await Course.create({
    ...courseData,
    instructor: instructorId,
  });

  return course;
};

// Get all courses with pagination
export const getCourses = async (query, user) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = {};

  // Instructors can view only their own courses.
  if (user.role === "instructor") {
    filter.instructor = user._id;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate("instructor", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Course.countDocuments(filter),
  ]);

  return {
    courses,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get a single course
export const getCourseById = async (courseId, user) => {
  const course = await Course.findById(courseId).populate(
    "instructor",
    "name email"
  );

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor._id.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    const error = new Error("You are not authorized to view this course");
    error.statusCode = 403;
    throw error;
  }

  return course;
};

// Update a course
export const updateCourse = async (courseId, courseData, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = user.role === "admin";
  const isOwner = course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    const error = new Error("You are not authorized to update this course");
    error.statusCode = 403;
    throw error;
  }

  Object.assign(course, courseData);

  await course.save();

  return course;
};

// Delete a course
export const deleteCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = user.role === "admin";
  const isOwner = course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    const error = new Error("You are not authorized to delete this course");
    error.statusCode = 403;
    throw error;
  }

  await course.deleteOne();

  return { message: "Course deleted successfully" };
};
