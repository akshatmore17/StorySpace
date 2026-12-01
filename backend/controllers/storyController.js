const Story = require("../models/Story");
const View = require("../models/View");
const User = require("../models/User");

// CREATE A NEW STORY
const createStory = async (req, res) => {
  try {
    const { caption, privacy } = req.body||{};

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "Story media is required",
      });
    }

    const allowedPrivacy = [
      "Public",
      "Followers Only",
      "Close Friends",
    ];

    if (privacy && !allowedPrivacy.includes(privacy)) {
      return res.status(400).json({
        message: "Invalid privacy setting",
      });
    }

    const media = req.files.map((file) => ({
      url: file.path,
      mediaType: file.mimetype.startsWith("video/")
        ? "video"
        : "image",
    }));

    const story = await Story.create({
      owner: req.user._id,
      media,
      caption,
      privacy: privacy || "Public",
    });

    res.status(201).json({
      message: "Story created successfully",
      story,
    });
  } catch (error) {
    console.error("Create story error:", error);

    res.status(500).json({
      message: "Unable to create story",
    });
  }
};

// GET STORIES ACCORDING TO PRIVACY
const getStories = async (req, res) => {
  try {
    console.log("GET STORIES USER:", req.user);
    if (!req.user) {
      return res.status(401).json({
        message: "User authentication missing", 
      });
    }
    const currentUser = req.user;

    // Find accounts that have added the logged-in user
    // to their Close Friends list
    const closeFriendsStoryOwners = await User.find({
      closeFriends: currentUser._id,
    }).distinct("_id");

    const stories = await Story.find({
      isArchived: false,
      expiresAt: { $gt: new Date() },

      $or: [
        // User can always see their own stories
        {
          owner: currentUser._id,
        },

        // Everyone can see public stories
        {
          privacy: "Public",
        },

        // Only followers can see these stories
        {
          privacy: "Followers Only",
          owner: {
            $in: currentUser.following || [],
          },
        },

        // Only Close Friends can see these stories
        {
          privacy: "Close Friends",
          owner: {
            $in: closeFriendsStoryOwners,
          },
        },
      ],
    })
      .populate("owner", "name username profilePicture")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: stories.length,
      stories,
    });
  } catch (error) {
    console.error("Get stories error:", error);

    res.status(500).json({
      message: "Unable to retrieve stories",
    });
  }
};

// ARCHIVE EXPIRED STORIES
const archiveExpiredStories = async (req, res) => {
  try {
    const result = await Story.updateMany(
      {
        isArchived: false,
        expiresAt: { $lte: new Date() },
      },
      {
        $set: { isArchived: true },
      }
    );

    console.log("Matched documents:", result.matchedCount);
    console.log("Modified documents:", result.modifiedCount);

    res.status(200).json({
      message: "Expired stories archived successfully",
      matchedCount: result.matchedCount,
      archivedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Archive error:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// RECORD A STORY VIEW
const recordStoryView = async (req, res) => {
  try {
    const { storyId, progress, completed } = req.body;

    if (!storyId) {
      return res.status(400).json({
        message: "Story ID is required",
      });
    }

    const story = await Story.findById(storyId);

    if (
      !story ||
      story.isArchived ||
      story.expiresAt <= new Date()
    ) {
      return res.status(404).json({
        message: "Story not found or expired",
      });
    }

    // Check whether the user is allowed to view this story
    const isOwner = story.owner?.equals(req.user._id);
    const isPublic = story.privacy === "Public";

    const isFollower =
      story.privacy === "Followers Only" &&
      req.user.following.some((id) =>
        id.equals(story.owner)
      );

    const owner = story.owner
      ? await User.findById(story.owner).select("closeFriends")
      : null;

    const isCloseFriend =
      story.privacy === "Close Friends" &&
      owner?.closeFriends.some((id) =>
        id.equals(req.user._id)
      );

    if (
      !isOwner &&
      !isPublic &&
      !isFollower &&
      !isCloseFriend
    ) {
      return res.status(403).json({
        message: "You are not allowed to view this story",
      });
    }

    const view = await View.findOneAndUpdate(
      {
        storyId,
        viewer: req.user._id,
      },
      {
        $set: {
          progress: Math.min(
            100,
            Math.max(0, Number(progress) || 0)
          ),
          completed: Boolean(completed),
        },
        $setOnInsert: {
          viewedAt: new Date(),
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      message: "Story view recorded successfully",
      view,
    });
  } catch (error) {
    console.error("Record story view error:", error);

    res.status(500).json({
      message: "Unable to record story view",
    });
  }
};

// SEED LEGACY TEST USERS
const seedUsers = async (req, res) => {
  try {
    const users = [
      { userId: 1, name: "Rahul", username: "rahul" },
      { userId: 2, name: "Priya", username: "priya" },
      { userId: 3, name: "Amit", username: "amit" },
      { userId: 4, name: "Sneha", username: "sneha" },
      { userId: 5, name: "Rohit", username: "rohit" },
    ];

    for (const user of users) {
      await User.findOneAndUpdate(
        { userId: user.userId },
        { $set: user },
        { upsert: true, new: true }
      );
    }

    res.status(200).json({
      message: "Users added successfully",
      users,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET STORY VIEWERS (OWNER ONLY)
const getStoryViewers = async (req, res) => {
  try {
    const { storyId } = req.params;

    const story = await Story.findById(storyId);

    if (!story) {
      return res.status(404).json({
        message: "Story not found",
      });
    }

    if (!story.owner || !story.owner.equals(req.user._id)) {
      return res.status(403).json({
        message: "You are not allowed to view this story's viewers",
      });
    }

    const views = await View.find({ storyId })
      .populate("viewer", "name username profilePicture")
      .sort({ viewedAt: -1 })
      .lean();

    const viewers = views
      .filter((view) => view.viewer)
      .map((view) => ({
        userId: view.viewer._id,
        name: view.viewer.name,
        username: view.viewer.username,
        profilePicture: view.viewer.profilePicture,
        viewedAt: view.viewedAt,
        completed: view.completed,
        progress: view.progress,
      }));

    res.status(200).json({
      storyId,
      totalViewers: viewers.length,
      viewers,
    });
  } catch (error) {
    console.error("Get story viewers error:", error);

    res.status(500).json({
      message: "Unable to retrieve story viewers",
    });
  }
};

module.exports = {
  createStory,
  getStories,
  archiveExpiredStories,
  recordStoryView,
  seedUsers,
  getStoryViewers,
};