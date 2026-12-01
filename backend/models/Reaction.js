const mongoose = require("mongoose");

const reactionSchema = new mongoose.Schema(
  {
    storyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Story",
      required: true,
    },

    // Legacy numeric user ID
    userId: {
      type: Number,
      required: false,
    },

    // New authenticated user ID
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    emoji: {
      type: String,
      enum: ["❤️", "😂", "😍", "😮", "😢", "🔥"],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate reactions from legacy users
reactionSchema.index(
  { storyId: 1, userId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      userId: { $exists: true },
    },
  }
);

// Prevent duplicate reactions from authenticated users
reactionSchema.index(
  { storyId: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      user: { $exists: true },
    },
  }
);

const Reaction = mongoose.model("Reaction", reactionSchema);

module.exports = Reaction;