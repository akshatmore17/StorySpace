require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const cron = require("node-cron");

const storyRoutes = require("./routes/storyRoutes");
const { archiveExpiredStories } = require("./controllers/storyController");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/stories", storyRoutes);
const userRoutes = require("./routes/userRoutes");
app.use("/api/users", userRoutes);  
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.send("StorySpace Backend is running!");
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");
    console.log("CONNECTED DATABASE:", mongoose.connection.name);
    console.log("CONNECTED HOST:", mongoose.connection.host);

    // Automatically archive expired stories every hour
    cron.schedule("0 * * * *", async () => {
      try {
        const result = await require("./models/Story").updateMany(
          {
            isArchived: false,
            expiresAt: { $lte: new Date() },
          },
          {
            $set: { isArchived: true },
          }
        );

        console.log(
          `Expired stories archived: ${result.modifiedCount}`
        );
      } catch (error) {
        console.error("Story archiving error:", error.message);
      }
    });

    console.log("Story expiration scheduler started!");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
  });