
import QuizAttempt from "../models/QuizAttempt.js";
import Question from "../models/Question.js";
import Progress from "../models/Progress.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";

import {
  generateWeakTopicRecommendations,
} from "./ai.service.js";

const WEAK_TOPIC_THRESHOLD = 60;

// Match the result endpoint, including attempts created before quiz snapshots.
const hasVisibleResult = (attempt) =>
  Boolean(attempt.quiz && (attempt.quizSnapshot?.showResultImmediately ?? attempt.quiz.showResultImmediately));

/**
 * Get student quiz performance analytics.
 * Includes only evaluated and expired attempts.
 */
export const getStudentQuizAnalytics = async (studentId) => {
  const records = await QuizAttempt.find({
    student: studentId,
    status: { $in: ["evaluated", "expired"] },
  })
    .select("quiz quizSnapshot.showResultImmediately percentage obtainedMarks totalMarks isPassed status submittedAt createdAt")
    .populate({
      path: "quiz",
      select: "title course showResultImmediately",
      populate: {
        path: "course",
        select: "title",
      },
    })
    .sort({ submittedAt: -1, createdAt: -1 })
    .lean();

  const attempts = records.filter(hasVisibleResult);
  const totalAttempts = attempts.length;

  const validPercentages = attempts
    .map((attempt) => Number(attempt.percentage))
    .filter((percentage) => Number.isFinite(percentage));

  const averagePercentage =
    validPercentages.length > 0
      ? Number(
          (
            validPercentages.reduce((sum, value) => sum + value, 0) /
            validPercentages.length
          ).toFixed(2)
        )
      : 0;

  const passedAttempts = attempts.filter(
    (attempt) => attempt.isPassed === true
  ).length;

  const failedAttempts = attempts.filter(
    (attempt) => attempt.isPassed === false
  ).length;

  const recentPerformance = attempts.slice(0, 10).map((attempt) => ({
    attemptId: attempt._id,
    quizId: attempt.quiz?._id ?? null,
    quizTitle: attempt.quiz?.title ?? "Unknown Quiz",
    courseTitle: attempt.quiz?.course?.title ?? "Unknown Course",
    percentage: attempt.percentage ?? 0,
    obtainedMarks: attempt.obtainedMarks ?? 0,
    totalMarks: attempt.totalMarks ?? 0,
    isPassed: attempt.isPassed ?? false,
    status: attempt.status,
    submittedAt: attempt.submittedAt ?? attempt.createdAt,
  }));

  return {
    totalAttempts,
    passedAttempts,
    failedAttempts,
    averagePercentage,
    recentPerformance,
  };
};

/**
 * Get topic-wise student performance analytics.
 * Includes only evaluated and expired attempts.
 */
export const getStudentTopicAnalytics = async (studentId) => {
  const records = await QuizAttempt.find({
    student: studentId,
    status: { $in: ["evaluated", "expired"] },
  })
    .select("answers quiz quizSnapshot.showResultImmediately")
    .populate("quiz", "showResultImmediately")
    .lean();
  const attempts = records.filter(hasVisibleResult);

  const questionIds = [
    ...new Set(
      attempts.flatMap((attempt) =>
        (attempt.answers || []).map((answer) =>
          answer.question?.toString()
        )
      ).filter(Boolean)
    ),
  ];

  if (questionIds.length === 0) {
    return {
      topicPerformance: [],
      weakTopics: [],
    };
  }

  const questions = await Question.find({
    _id: { $in: questionIds },
  })
    .select("_id topic questionType correctOptionIndex correctOptionIndices marks")
    .lean();

  const questionMap = new Map(
    questions.map((question) => [
      question._id.toString(),
      question,
    ])
  );

  const topicMap = new Map();

  attempts.forEach((attempt) => {
    (attempt.answers || []).forEach((answer) => {
      const question = questionMap.get(
        answer.question?.toString()
      );

      if (!question) {
        return;
      }

      const topic =
        question.topic?.trim() || "Uncategorized";

      if (!topicMap.has(topic)) {
        topicMap.set(topic, {
          topic,
          attemptedQuestions: 0,
          correctAnswers: 0,
          incorrectAnswers: 0,
          obtainedMarks: 0,
          totalMarks: 0,
        });
      }

      const topicData = topicMap.get(topic);

      const isCorrect = question.questionType === "multiple_select"
        ? Array.isArray(answer.selectedOptionIndices) &&
          answer.selectedOptionIndices.length === question.correctOptionIndices?.length &&
          answer.selectedOptionIndices.every((index) => question.correctOptionIndices.includes(index))
        : answer.selectedOptionIndex === question.correctOptionIndex;

      topicData.attemptedQuestions += 1;
      topicData.totalMarks += question.marks || 0;

      if (isCorrect) {
        topicData.correctAnswers += 1;
        topicData.obtainedMarks += question.marks || 0;
      } else {
        topicData.incorrectAnswers += 1;
      }
    });
  });

  const topicPerformance = Array.from(
    topicMap.values()
  )
    .map((topicData) => {
      const accuracy =
        topicData.attemptedQuestions > 0
          ? Number(
              (
                (topicData.correctAnswers /
                  topicData.attemptedQuestions) *
                100
              ).toFixed(2)
            )
          : 0;

      return {
        ...topicData,
        accuracy,
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy);

  const weakTopics = topicPerformance.filter(
    (topic) =>
      topic.accuracy < WEAK_TOPIC_THRESHOLD
  );

  return {
    topicPerformance,
    weakTopics,
  };
};

/**
 * Generate AI recommendations with fallback support.
 */
export const getStudentWeakTopicRecommendations = async (
  topicAnalytics
) => {
  try {
    return await generateWeakTopicRecommendations({
      topicPerformance: topicAnalytics.topicPerformance,
      weakTopics: topicAnalytics.weakTopics,
    });
  } catch (error) {
    console.error(
      "AI Recommendation Error:",
      error.message
    );

    if (topicAnalytics.topicPerformance.length === 0) {
      return "Start attempting quizzes to receive personalized learning recommendations.";
    }

    if (topicAnalytics.weakTopics.length === 0) {
      return "Your topic performance is good. Continue practicing regularly to maintain your progress.";
    }

    const weakTopicNames = topicAnalytics.weakTopics
      .map((topic) => topic.topic)
      .join(", ");

    return (
      `AI recommendations are temporarily unavailable. ` +
      `Focus on these topics: ${weakTopicNames}. ` +
      "Revise the concepts and practice more questions to improve your accuracy."
    );
  }
};

/**
 * Get course completion analytics for enrolled courses.
 * Cancelled enrollments are excluded.
 */
export const getStudentCourseCompletionAnalytics = async (studentId) => {
  const enrollments = await Enrollment.find({
    student: studentId,
    status: { $in: ["active", "completed"] },
  })
    .select("course")
    .lean();

  const enrolledCourseIds = enrollments.map(
    (enrollment) => enrollment.course
  );

  if (enrolledCourseIds.length === 0) {
    return [];
  }

  const courses = await Course.find({
    _id: { $in: enrolledCourseIds },
    status: "published",
  })
    .select("_id title")
    .lean();

  if (courses.length === 0) {
    return [];
  }

  const courseIds = courses.map((course) => course._id);

  const modules = await Module.find({
    course: { $in: courseIds },
    isPublished: true,
  })
    .select("_id course")
    .lean();

  const moduleCourseMap = new Map();

  modules.forEach((module) => {
    moduleCourseMap.set(
      module._id.toString(),
      module.course.toString()
    );
  });

  const moduleIds = modules.map((module) => module._id);

  const lessons = await Lesson.find({
    module: { $in: moduleIds },
    isPublished: true,
  })
    .select("_id module")
    .lean();

  const lessonCourseMap = new Map();

  lessons.forEach((lesson) => {
    const courseId = moduleCourseMap.get(
      lesson.module.toString()
    );

    if (courseId) {
      lessonCourseMap.set(
        lesson._id.toString(),
        courseId
      );
    }
  });

  const lessonIds = lessons.map((lesson) => lesson._id);

  const completedProgress = lessonIds.length > 0
    ? await Progress.find({
        student: studentId,
        course: { $in: courseIds },
        lesson: { $in: lessonIds },
        isCompleted: true,
      })
        .select("lesson")
        .lean()
    : [];

  const completedCountMap = new Map();

  completedProgress.forEach((progress) => {
    const courseId = lessonCourseMap.get(
      progress.lesson.toString()
    );

    if (courseId) {
      completedCountMap.set(
        courseId,
        (completedCountMap.get(courseId) || 0) + 1
      );
    }
  });

  return courses.map((course) => {
    const courseId = course._id.toString();

    const totalLessons = lessons.filter((lesson) => {
      return lessonCourseMap.get(
        lesson._id.toString()
      ) === courseId;
    }).length;

    const completedLessons =
      completedCountMap.get(courseId) || 0;

    const remainingLessons = Math.max(
      totalLessons - completedLessons,
      0
    );

    const completionPercentage =
      totalLessons > 0
        ? Number(
            ((completedLessons / totalLessons) * 100).toFixed(2)
          )
        : 0;

    return {
      courseId: course._id,
      courseTitle: course.title,
      totalLessons,
      completedLessons,
      remainingLessons,
      completionPercentage,
    };
  });
};

/**
 * Get combined student AI analytics.
 */
export const getStudentAIAnalytics = async (studentId) => {
  const [
    quizAnalytics,
    topicAnalytics,
    courseAnalytics,
  ] = await Promise.all([
    getStudentQuizAnalytics(studentId),
    getStudentTopicAnalytics(studentId),
    getStudentCourseCompletionAnalytics(studentId),
  ]);

  const aiRecommendations =
    await getStudentWeakTopicRecommendations(topicAnalytics);

  return {
    quizAnalytics,
    topicAnalytics,
    courseAnalytics,
    aiRecommendations,
  };
};
