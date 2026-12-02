import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {
  const params = new URLSearchParams(window.location.search);

  const resetToken = params.get("token");
  const resetEmail = params.get("email");
  const isResetPage = window.location.pathname === "/reset-password";

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    localStorage.getItem("storyspace_token")
  );

  const [isSignup, setIsSignup] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    identifier: "",
    password: "",
  });

  // Verify saved login session
  useEffect(() => {
    async function checkLogin() {
      if (isResetPage) {
        setCheckingSession(false);
        return;
      }

      if (!token) {
        setCheckingSession(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Session expired. Please log in again.");
        }

        setUser(data.user);
      } catch (err) {
        localStorage.removeItem("storyspace_token");
        setToken(null);
        setUser(null);
        setError(err.message);
      } finally {
        setCheckingSession(false);
      }
    }

    checkLogin();
  }, [token, isResetPage]);

  // Handle form input
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Signup, login, forgot password and reset password
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      let endpoint = "";
      let requestBody = {};

      if (isResetPage) {
        if (!resetToken || !resetEmail) {
          throw new Error("Invalid password reset link.");
        }

        if (newPassword.length < 6) {
          throw new Error("Password must contain at least 6 characters.");
        }

        if (newPassword !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        endpoint = "reset-password";

        requestBody = {
          token: resetToken,
          email: resetEmail,
          password: newPassword,
        };
      } else if (isForgotPassword) {
        endpoint = "forgot-password";

        requestBody = {
          email: form.email,
        };
      } else {
        endpoint = isSignup ? "register" : "login";

        requestBody = isSignup
          ? {
              name: form.name,
              username: form.username,
              email: form.email,
              password: form.password,
            }
          : {
              identifier: form.identifier,
              password: form.password,
            };
      }

      const response = await fetch(
        `${API_URL}/api/auth/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (isResetPage) {
        setResetComplete(true);
        setNewPassword("");
        setConfirmPassword("");
        setSuccess(data.message);
      } else if (isForgotPassword) {
        setSuccess(data.message);
      } else {
        localStorage.setItem("storyspace_token", data.token);

        setToken(data.token);
        setUser(data.user);
        setError("");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Switch between signup and login
  function switchAuthMode() {
    setIsSignup((previous) => !previous);
    setIsForgotPassword(false);
    setShowPassword(false);
    setError("");
    setSuccess("");

    setForm({
      name: "",
      username: "",
      email: "",
      identifier: "",
      password: "",
    });
  }

  // Open forgot password screen
  function openForgotPassword() {
    setIsForgotPassword(true);
    setIsSignup(false);
    setError("");
    setSuccess("");

    setForm((previous) => ({
      ...previous,
      email: previous.identifier.includes("@")
        ? previous.identifier
        : "",
    }));
  }

  // Return to login
  function backToLogin() {
    setIsForgotPassword(false);
    setIsSignup(false);
    setError("");
    setSuccess("");
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem("storyspace_token");

    setToken(null);
    setUser(null);
    setShowPassword(false);
    setError("");
    setSuccess("");

    setForm({
      name: "",
      username: "",
      email: "",
      identifier: "",
      password: "",
    });
  }

  if (checkingSession) {
    return (
      <div className="auth-page">
        <h2>Loading StorySpace...</h2>
      </div>
    );
  }

  // RESET PASSWORD PAGE
  if (isResetPage) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1 className="auth-logo">StorySpace</h1>

          {resetComplete ? (
            <>
              <h2>Password Updated!</h2>

              <p className="auth-subtitle">
                Your password has been changed successfully.
                You can now log in using your new password.
              </p>

              <button
                type="button"
                onClick={() => {
                  window.location.href = "/";
                }}
              >
                Back to Login
              </button>
            </>
          ) : (
            <>
              <h2>Reset Your Password</h2>

              <p className="auth-subtitle">
                Create a new password for your StorySpace account.
              </p>

              {!resetToken || !resetEmail ? (
                <p className="auth-error">
                  Invalid password reset link. Please request a new link.
                </p>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="password-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="New password"
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      minLength={6}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <div className="password-wrapper">
                    <input
                      type={
                        showConfirmPassword ? "text" : "password"
                      }
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength={6}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowConfirmPassword((previous) => !previous)
                      }
                    >
                      {showConfirmPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {error && (
                    <p className="auth-error">{error}</p>
                  )}

                  <button type="submit" disabled={loading}>
                    {loading ? "Updating..." : "Reset Password"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // LOGIN AND SIGNUP PAGE
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1 className="auth-logo">StorySpace</h1>

          <p className="auth-subtitle">
            {isForgotPassword
              ? "Recover access to your StorySpace account"
              : isSignup
              ? "Create an account to join StorySpace"
              : "Log in to connect with your friends"}
          </p>

          <form onSubmit={handleSubmit}>
            {isForgotPassword ? (
              <input
                type="email"
                name="email"
                placeholder="Enter your registered email"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
              />
            ) : isSignup ? (
              <>
                <input
                  type="text"
                  name="name"
                  placeholder="Full name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />

                <input
                  type="text"
                  name="username"
                  placeholder="Create username"
                  value={form.username}
                  onChange={handleChange}
                  required
                  autoComplete="username"
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
              </>
            ) : (
              <input
                type="text"
                name="identifier"
                placeholder="Username or email"
                value={form.identifier}
                onChange={handleChange}
                required
                autoComplete="username"
              />
            )}

            {!isForgotPassword && (
              <div className="password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder={
                    isSignup ? "Create password" : "Password"
                  }
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={isSignup ? 6 : undefined}
                  autoComplete={
                    isSignup ? "new-password" : "current-password"
                  }
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            )}

            {error && (
              <p className="auth-error">{error}</p>
            )}

            {success && (
              <p className="auth-success">{success}</p>
            )}

            <button type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : isForgotPassword
                ? "Send Reset Link"
                : isSignup
                ? "Sign Up"
                : "Log In"}
            </button>
          </form>

          {!isSignup && !isForgotPassword && (
            <div className="auth-switch">
              <button
                type="button"
                onClick={openForgotPassword}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {isForgotPassword ? (
            <div className="auth-switch">
              Remember your password?

              <button type="button" onClick={backToLogin}>
                Log In
              </button>
            </div>
          ) : (
            <div className="auth-switch">
              {isSignup
                ? "Already have an account?"
                : "Don't have an account?"}

              <button type="button" onClick={switchAuthMode}>
                {isSignup ? "Log In" : "Sign Up"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // TEMPORARY HOME SCREEN
  return (
    <div className="app">
      <header className="navbar">
        <h1>StorySpace</h1>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Log Out
        </button>
      </header>

      <main className="main-content">
        <h2>Welcome, {user.name}!</h2>

        <p className="subtitle">
          @{user.username}
        </p>

        <p>
          Your account is successfully connected to StorySpace.
        </p>
      </main>
    </div>
  );
}

export default App;