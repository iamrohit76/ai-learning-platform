
import AIConversation from "../models/AIConversation.js";

// CREATE NEW CONVERSATION

export const createConversation = async ({
  studentId,
  courseId = null,
  title = "New AI Conversation",
}) => {
  const conversation = await AIConversation.create({
    student: studentId,
    course: courseId,
    title: title.trim(),
    messages: [],
  });

  return conversation;
};

// ADD SINGLE MESSAGE TO CONVERSATION

export const addConversationMessage = async ({
  conversationId,
  studentId,
  role,
  content,
  materialId = null,
}) => {
  const conversation = await AIConversation.findOneAndUpdate(
    {
      _id: conversationId,
      student: studentId,
      isArchived: false,
    },
    {
      $push: {
        messages: {
          role,
          content,
          material: materialId,
          createdAt: new Date(),
        },
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!conversation) {
    const error = new Error(
      "Conversation not found or access denied."
    );
    error.statusCode = 404;
    throw error;
  }

  return conversation;
};

// SAVE STUDENT QUESTION AND AI ANSWER TOGETHER

export const addConversationExchange = async ({
  conversationId,
  studentId,
  question,
  answer,
  materialId = null,
}) => {
  const now = new Date();

  const conversation = await AIConversation.findOneAndUpdate(
    {
      _id: conversationId,
      student: studentId,
      isArchived: false,
    },
    {
      $push: {
        messages: {
          $each: [
            {
              role: "user",
              content: question,
              material: materialId,
              createdAt: now,
            },
            {
              role: "assistant",
              content: answer,
              material: materialId,
              createdAt: new Date(now.getTime() + 1),
            },
          ],
        },
      },
      $set: {
        updatedAt: now,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!conversation) {
    const error = new Error(
      "Conversation not found or access denied."
    );
    error.statusCode = 404;
    throw error;
  }

  return conversation;
};

// GET STUDENT CONVERSATION HISTORY

export const getStudentConversations = async ({
  studentId,
  page = 1,
  limit = 10,
}) => {
  const skip = (page - 1) * limit;

  const [conversations, totalConversations] = await Promise.all([
    AIConversation.find({
      student: studentId,
      isArchived: false,
    })
      .select("title course createdAt updatedAt")
      .populate("course", "title")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    AIConversation.countDocuments({
      student: studentId,
      isArchived: false,
    }),
  ]);

  return {
    conversations,
    pagination: {
      currentPage: page,
      limit,
      totalConversations,
      totalPages: Math.ceil(totalConversations / limit),
    },
  };
};

// GET SINGLE CONVERSATION

export const getConversationById = async ({
  conversationId,
  studentId,
}) => {
  const conversation = await AIConversation.findOne({
    _id: conversationId,
    student: studentId,
    isArchived: false,
  })
    .populate("course", "title")
    .populate("messages.material", "title")
    .lean();

  if (!conversation) {
    const error = new Error(
      "Conversation not found or access denied."
    );
    error.statusCode = 404;
    throw error;
  }

  return conversation;
};

// ARCHIVE CONVERSATION

export const archiveConversation = async ({
  conversationId,
  studentId,
}) => {
  const conversation = await AIConversation.findOneAndUpdate(
    {
      _id: conversationId,
      student: studentId,
      isArchived: false,
    },
    {
      $set: {
        isArchived: true,
      },
    },
    {
      new: true,
    }
  );

  if (!conversation) {
    const error = new Error(
      "Conversation not found or already archived."
    );
    error.statusCode = 404;
    throw error;
  }

  return conversation;
};
