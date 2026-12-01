const express = require("express");
const router = express.Router();    
const protect = require("../middleware/authMiddleware");

const {
  registerUser,
  loginUser,
} = require("../controllers/authController");

// Register a new account
router.post("/register", registerUser);

// Login to an existing account
router.post("/login", loginUser);
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    message: "User authenticated successfully",
    user: {
      id: req.user._id,
      name: req.user.name,
      username: req.user.username,
      email: req.user.email,
    },
  });
});

router.get("/me", protect, (req, res) => {
  res.status(200).json({
    message: "User authenticated successfully",
    user: {
      id: req.user._id,
      name: req.user.name,
      username: req.user.username,
      email: req.user.email,
    },
  });
});

module.exports = router;