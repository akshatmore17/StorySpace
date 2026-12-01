const mongoose = require("mongoose");

const storySchema = new mongoose.Schema(
  {
    // Legacy numeric owner ID (existing stories)
    ownerId: {
      type: Number,
      required: false,
    },

    // New authenticated account owner
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    media: [
      {
        url: {
          type: String,
          required: true,
        },
        mediaType: {
          type: String,
          enum: ["image", "video"],
          required: true,
        },
      },
    ],

    caption: {
      type: String,
      default: "",
    },

    privacy: {
      type: String,
      enum: ["Public", "Followers Only", "Close Friends"],
      default: "Public",
    },

    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Story = mongoose.model("Story", storySchema);

module.exports = Story;