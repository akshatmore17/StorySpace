const express = require("express");
const router = express.Router();
console.log(" STORY ROUTES FILE LOADED");

const upload = require("../middleware/upload");
const protect = require("../middleware/authMiddleware");

const {
  createStory,
  getStories,
  archiveExpiredStories,
  recordStoryView,
  seedUsers,
  getStoryViewers,
} = require("../controllers/storyController");


router.post("/", protect, upload.array("media", 10), createStory);
router.get("/", protect, getStories);
console.log("STORY GET ROUTES REGISTERED");
router.post("/view", protect, recordStoryView);
router.get("/:storyId/viewers", protect, getStoryViewers);
module.exports = router;