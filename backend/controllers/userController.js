const User = require("../models/User");
const mongoose = require("mongoose");

// FOLLOW A USER
const followUser = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    // Prevent following yourself
    if (targetUserId === currentUserId.toString()) {
      return res.status(400).json({
        message: "You cannot follow yourself",
      });
    }

    const targetUser = await User.findById(targetUserId);

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Check whether already following
    const alreadyFollowing = targetUser.followers.some(
      (id) => id.equals(currentUserId)
    );

    console.log("FOLLOW CONTROLLER EXECUTED");
    console.log("TARGET USER:", targetUser.username);
    console.log("IS PRIVATE:", targetUser.isPrivate);
    console.log("FOLLOWERS:", targetUser.followers.map(id => id.toString()));
    console.log("CURRENT USER ID:", currentUserId.toString());

    if (alreadyFollowing) {
      return res.status(400).json({
        message: "You are already following this user",
      });
    }

    // PRIVATE ACCOUNT
    if (targetUser.isPrivate) {
      const requestExists = targetUser.followRequests.some(
        (id) => id.equals(currentUserId)
      );

      if (requestExists) {
        return res.status(200).json({
          message: "Follow request already sent",
        });
      }

      await User.findByIdAndUpdate(targetUserId, {
        $addToSet: {
          followRequests: currentUserId,
        },
      });

      return res.status(200).json({
        message: "Follow request sent successfully",
      });
    }

    // PUBLIC ACCOUNT
    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $addToSet: {
          following: targetUserId,
        },
      }),

      User.findByIdAndUpdate(targetUserId, {
        $addToSet: {
          followers: currentUserId,
        },
      }),
    ]);

    res.status(200).json({
      message: "You are now following this user",
    });

  } catch (error) {
    console.error("Follow user error:", error);

    res.status(500).json({
      message: "Unable to follow user",
    });
  }
};

// UNFOLLOW A USER
const unfollowUser = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    if (targetUserId === currentUserId.toString()) {
      return res.status(400).json({
        message: "You cannot unfollow yourself",
      });
    }

    const targetUser = await User.findById(targetUserId);
    const rawUser = await mongoose.connection
  .collection("users")
  .findOne({
    _id: new mongoose.Types.ObjectId(targetUserId),
  });

console.log("MONGOOSE isPrivate:", targetUser?.isPrivate);
console.log("RAW DATABASE isPrivate:", rawUser?.isPrivate);
console.log("FULL RAW DATABASE USER:", rawUser);
    console.log("TARGET USER:", targetUser?.username);
    console.log("PRIVATE ACCOUNT:", targetUser?.isPrivate);
    console.log("FOLLOWERS:", targetUser?.followers);
    console.log("FOLLOW REQUESTS:", targetUser?.followRequests);
    console.log("CURRENT USER:", currentUserId);

    if (!targetUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isFollowing = targetUser.followers.some(
      (id) => id.equals(currentUserId)
    );

    if (!isFollowing) {
      return res.status(400).json({
        message: "You are not following this user",
      });
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $pull: { following: targetUserId },
      }),

      User.findByIdAndUpdate(targetUserId, {
        $pull: { followers: currentUserId },
      }),
    ]);

    res.status(200).json({
      message: "You have unfollowed this user",
    });

  } catch (error) {
    console.error("Unfollow user error:", error);

    res.status(500).json({
      message: "Unable to unfollow user",
    });
  }
};

// GET PENDING FOLLOW REQUESTS
const getFollowRequests = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("followRequests", "name username profilePicture")
      .select("followRequests");

    res.status(200).json({
      count: user.followRequests.length,
      requests: user.followRequests,
    });
  } catch (error) {
    console.error("Get follow requests error:", error);
    res.status(500).json({
      message: "Unable to retrieve follow requests",
    });
  }
};

// ACCEPT FOLLOW REQUEST
const acceptFollowRequest = async (req, res) => {
  try {
    const requesterId = req.params.userId;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(requesterId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const currentUser = await User.findById(currentUserId);

    const requestExists = currentUser.followRequests.some(
      (id) => id.equals(requesterId)
    );

    if (!requestExists) {
      return res.status(404).json({
        message: "Follow request not found",
      });
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, {
        $pull: { followRequests: requesterId },
        $addToSet: { followers: requesterId },
      }),

      User.findByIdAndUpdate(requesterId, {
        $addToSet: { following: currentUserId },
      }),
    ]);

    res.status(200).json({
      message: "Follow request accepted successfully",
    });
  } catch (error) {
    console.error("Accept follow request error:", error);
    res.status(500).json({
      message: "Unable to accept follow request",
    });
  }
};

// REJECT FOLLOW REQUEST
const rejectFollowRequest = async (req, res) => {
  try {
    const requesterId = req.params.userId;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(requesterId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const result = await User.findOneAndUpdate(
      {
        _id: currentUserId,
        followRequests: requesterId,
      },
      {
        $pull: { followRequests: requesterId },
      }
    );

    if (!result) {
      return res.status(404).json({
        message: "Follow request not found",
      });
    }

    res.status(200).json({
      message: "Follow request rejected successfully",
    });
  } catch (error) {
    console.error("Reject follow request error:", error);
    res.status(500).json({
      message: "Unable to reject follow request",
    });
  }
};

console.log("CONTROLLER EXPORT CHECK:");
console.log("getFollowRequests:", typeof getFollowRequests);
console.log("acceptFollowRequest:", typeof acceptFollowRequest);
console.log("rejectFollowRequest:", typeof rejectFollowRequest);

module.exports = {
  followUser,
  unfollowUser,
  getFollowRequests,
  acceptFollowRequest,
  rejectFollowRequest,
};


