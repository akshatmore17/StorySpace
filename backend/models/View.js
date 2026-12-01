const mongoose = require("mongoose");

const viewSchema = new mongoose.Schema(
  {
    storyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Story",
      required: true,
    },

    // Legacy numeric viewer ID
    viewerId: {
      type: Number,
      required: false,
    },

    // New authenticated user ID
    viewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    viewedAt: {
      type: Date,
      default: Date.now,
    },

    completed: {
      type: Boolean,
      default: false,
    },

    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate views from legacy users
viewSchema.index(
  { storyId: 1, viewerId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      viewerId: { $exists: true },
    },
  }
);

// Prevent duplicate views from authenticated users
viewSchema.index(
  { storyId: 1, viewer: 1 },
  {
    unique: true,
    partialFilterExpression: {
      viewer: { $exists: true },
    },
  }
);

const View = mongoose.model("View", viewSchema);

module.exports = View;