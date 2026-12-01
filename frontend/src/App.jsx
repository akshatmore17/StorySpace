import { useEffect, useRef, useState } from "react";
import "./App.css";

function App() {
  const fileInputRef = useRef(null);

  const [selectedStory, setSelectedStory] = useState(null);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [stories, setStories] = useState([]);
  const [currentUser, setCurrentUser] = useState(1);
  const [storyViewers, setStoryViewers] = useState([]);
  const [showViewers, setShowViewers] = useState(false);

  const users = {
    1: { name: "Rahul", color: "#f97316" },
    2: { name: "Priya", color: "#3b82f6" },
    3: { name: "Amit", color: "#10b981" },
    4: { name: "Sneha", color: "#f43f5e" },
    5: { name: "Rohit", color: "#8b5cf6" },
  };

  // Fetch and group stories by user
  useEffect(() => {
    async function fetchStories() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/stories"
        );

        if (!response.ok) {
          throw new Error("Could not fetch stories");
        }

        const data = await response.json();

        const groupedStories = Object.values(
          data.stories.reduce((groups, story) => {
            const ownerKey = String(story.ownerId);

            const user = users[ownerKey] || {
              name: "Unknown",
              color: "#64748b",
            };

            if (!groups[ownerKey]) {
              groups[ownerKey] = {
                id: ownerKey,
                ownerId: story.ownerId,
                storyIds: [],
                name: user.name,
                color: user.color,
                media: [],
              };
            }

            groups[ownerKey].storyIds.push(story._id);

            groups[ownerKey].media.push(
              ...story.media.map((item) => ({
                url: item.url,
                mediaType: item.mediaType,
                storyId: story._id,
              }))
            );

            return groups;
          }, {})
        ).map((story) => ({
          ...story,
          mediaUrl: story.media[0]?.url,
          mediaType: story.media[0]?.mediaType,
        }));

        setStories(groupedStories);
      } catch (error) {
        console.error("Error fetching stories:", error);
      }
    }

    fetchStories();
  }, []);

  // Current media
  const currentMedia = selectedStory?.media?.[currentMediaIndex];

  // Fetch viewers for the currently displayed media
  useEffect(() => {
    if (!selectedStory || !currentMedia?.storyId) {
      setStoryViewers([]);
      return;
    }

    let cancelled = false;

    async function fetchViewers() {
      setStoryViewers([]);

      try {
        const response = await fetch(
          `http://localhost:5000/api/stories/${currentMedia.storyId}/viewers`
        );

        if (!response.ok) {
          throw new Error("Could not fetch story viewers");
        }

        const data = await response.json();

        if (!cancelled) {
          setStoryViewers(data.viewers || []);
        }
      } catch (error) {
        console.error("Error fetching viewers:", error);
      }
    }

    fetchViewers();

    return () => {
      cancelled = true;
    };
  }, [selectedStory, currentMedia?.storyId]);

  // Upload multiple images and videos
  async function handleFileUpload(event) {
    const files = Array.from(event.target.files).filter(
      (file) =>
        file.type.startsWith("image/") ||
        file.type.startsWith("video/")
    );

    if (files.length === 0) {
      alert("Please select an image or video.");
      return;
    }

    try {
      const formData = new FormData();

      formData.append("ownerId", String(currentUser));
      formData.append("caption", "");
      formData.append("privacy", "Public");

      files.forEach((file) => {
        formData.append("media", file);
      });

      const response = await fetch(
        "http://localhost:5000/api/stories",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Upload failed");
      }

      const savedStory = data.story;
      const selectedUser = users[currentUser];

      const newMedia = savedStory.media.map((item) => ({
        url: item.url,
        mediaType: item.mediaType,
        storyId: savedStory._id,
      }));

      setStories((previousStories) => {
        const existingUserStory = previousStories.find(
          (story) =>
            String(story.ownerId) === String(currentUser)
        );

        if (existingUserStory) {
          return previousStories.map((story) =>
            String(story.ownerId) === String(currentUser)
              ? {
                  ...story,
                  storyIds: [
                    savedStory._id,
                    ...story.storyIds,
                  ],
                  media: [...newMedia, ...story.media],
                  mediaUrl: newMedia[0]?.url,
                  mediaType: newMedia[0]?.mediaType,
                }
              : story
          );
        }

        const newStory = {
          id: String(currentUser),
          ownerId: currentUser,
          storyIds: [savedStory._id],
          name: selectedUser.name,
          color: selectedUser.color,
          media: newMedia,
          mediaUrl: newMedia[0]?.url,
          mediaType: newMedia[0]?.mediaType,
        };

        return [...previousStories, newStory];
      });

      alert("Story uploaded successfully!");
    } catch (error) {
      console.error("Story upload error:", error);
      alert(error.message);
    } finally {
      event.target.value = "";
    }
  }

  // Open story
  function openStory(story) {
    setSelectedStory(story);
    setCurrentMediaIndex(0);
    setStoryViewers([]);
    setShowViewers(false);
  }

  // Close story
  function closeStory() {
    setSelectedStory(null);
    setCurrentMediaIndex(0);
    setStoryViewers([]);
    setShowViewers(false);
  }

  // Next photo or video
  function nextMedia() {
    if (
      currentMediaIndex <
      selectedStory.media.length - 1
    ) {
      setCurrentMediaIndex((previous) => previous + 1);
      setShowViewers(false);
    } else {
      closeStory();
    }
  }

  // Previous photo or video
  function previousMedia() {
    if (currentMediaIndex > 0) {
      setCurrentMediaIndex((previous) => previous - 1);
      setShowViewers(false);
    }
  }

  return (
    <div className="app">
      <header className="navbar">
        <h1>StorySpace</h1>
        <span>Stories & Analytics</span>
      </header>

      <main className="main-content">
        <h2>Stories</h2>

        <div className="user-selector">
          <label htmlFor="userSelect">Select User: </label>

          <select
            id="userSelect"
            value={currentUser}
            onChange={(event) =>
              setCurrentUser(Number(event.target.value))
            }
          >
            <option value={1}>Rahul</option>
            <option value={2}>Priya</option>
            <option value={3}>Amit</option>
            <option value={4}>Sneha</option>
            <option value={5}>Rohit</option>
          </select>
        </div>

        <p className="subtitle">
          See what's happening today
        </p>

        <input
          type="file"
          accept="image/*,video/*"
          multiple
          ref={fileInputRef}
          onChange={handleFileUpload}
          hidden
        />

        <div className="stories-container">
          <div
            className="story-item"
            onClick={() => fileInputRef.current.click()}
          >
            <div className="story-circle add-circle">
              <span>+</span>
            </div>
            <p>Add Story</p>
          </div>

          {stories.map((story) => (
            <div
              className="story-item"
              key={story.id}
              onClick={() => openStory(story)}
            >
              <div className="story-circle">
                {story.mediaUrl ? (
                  story.mediaType === "image" ? (
                    <img src={story.mediaUrl} alt="Story" />
                  ) : (
                    <video src={story.mediaUrl} muted />
                  )
                ) : (
                  <div
                    className="story-avatar"
                    style={{ backgroundColor: story.color }}
                  >
                    {story.name.charAt(0)}
                  </div>
                )}
              </div>

              <p>{story.name}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Story Viewer */}
      {selectedStory && (
        <div
          className="story-viewer"
          onClick={closeStory}
        >
          <button
            className="close-button"
            onClick={closeStory}
          >
            ×
          </button>

          <div
            className="story-content"
            onClick={(event) => event.stopPropagation()}
          >
            <h3>{selectedStory.name}'s Story</h3>

            <div className="story-progress">
              {selectedStory.media.map((item, index) => (
                <div
                  key={index}
                  className="progress-segment"
                  style={{
                    backgroundColor:
                      index <= currentMediaIndex
                        ? "#ffffff"
                        : "#777777",
                  }}
                />
              ))}
            </div>

            {currentMedia ? (
              <div className="story-media-wrapper">
                {currentMedia.mediaType === "image" ? (
                  <img
                    src={currentMedia.url}
                    alt="Story"
                  />
                ) : (
                  <video
                    key={currentMedia.url}
                    src={currentMedia.url}
                    autoPlay
                    playsInline
                  />
                )}

                <div
                  className="story-tap-left"
                  onClick={previousMedia}
                />

                <div
                  className="story-tap-right"
                  onClick={nextMedia}
                />
              </div>
            ) : (
              <div
                className="placeholder-story"
                style={{
                  backgroundColor: selectedStory.color,
                }}
              >
                {selectedStory.name}
              </div>
            )}

            {/* Instagram-style viewer button */}
            <div className="story-bottom-bar">
              <button
                className="viewer-toggle"
                onClick={() =>
                  setShowViewers((previous) => !previous)
                }
                aria-label="Show story viewers"
                title="Viewers"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>

                <span>{storyViewers.length}</span>
              </button>
            </div>

            {/* Viewer list - visible after clicking eye icon */}
            {showViewers && (
              <div
                className="story-viewers"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="viewer-panel-header">
                  <h4>Views</h4>

                  <button
                    className="viewer-panel-close"
                    onClick={() => setShowViewers(false)}
                  >
                    ×
                  </button>
                </div>

                {storyViewers.length > 0 ? (
                  storyViewers.map((viewer) => (
                    <div
                      className="viewer-item"
                      key={viewer.userId}
                    >
                      {viewer.profilePicture ? (
                        <img
                          src={viewer.profilePicture}
                          alt={viewer.name}
                          className="viewer-avatar"
                        />
                      ) : (
                        <div className="viewer-avatar viewer-avatar-fallback">
                          {viewer.name?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                      )}

                      <div className="viewer-details">
                        <strong>{viewer.name}</strong>
                        <span>@{viewer.username}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="no-viewers">
                    No viewers yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;