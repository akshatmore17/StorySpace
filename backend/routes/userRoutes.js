const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  followUser,
  unfollowUser,
  getFollowRequests,
  acceptFollowRequest,
  rejectFollowRequest,
} = require("../controllers/userController");
console.log("FOLLOW:", typeof followUser);
console.log("UNFOLLOW:", typeof unfollowUser);
console.log("GET REQUESTS:", typeof getFollowRequests);
console.log("ACCEPT:", typeof acceptFollowRequest);
console.log("REJECT:", typeof rejectFollowRequest);
console.log("PROTECT:", typeof protect);


// Follow a user
router.post("/:userId/follow", protect, followUser);

// Unfollow a user
router.delete("/:userId/follow", protect, unfollowUser);

// Get pending follow requests
router.get("/follow-requests", protect, getFollowRequests);

// Accept a follow request
router.post("/:userId/accept", protect, acceptFollowRequest);

// Reject a follow request
router.delete("/:userId/reject", protect, rejectFollowRequest);

module.exports = router;