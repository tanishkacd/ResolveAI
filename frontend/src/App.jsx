import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useEffect, useCallback } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL;
// FORM VALIDATION HELPERS

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const validateAuthForm = (formData, isSignup) => {
  const name = formData.name.trim();
  const email = formData.email.trim();
  const password = formData.password;

  if (isSignup && !name) {
    return "Please enter your full name.";
  }

  if (isSignup && name.length < 2) {
    return "Name must contain at least 2 characters.";
  }

  if (!email) {
    return "Email address is required.";
  }

  if (!isValidEmail(email)) {
    return "Please enter a valid email address.";
  }

  if (!password) {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (isSignup && password !== formData.confirmPassword) {
    return "Passwords do not match.";
  }

  return null;
};

function App() {
  // AUTHENTICATION
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  // SETTINGS
  // UPDATE PROFILE
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    const name = profileForm.name.trim();
    const email = profileForm.email.trim().toLowerCase();

    if (!name || !email) {
      setProfileMessage("Name and email cannot be empty.");
      setProfileMessageType("error");
      return;
    }

    try {
      setProfileLoading(true);
      setProfileMessage("");

      const data = await chatApiRequest("/api/user/profile", {
        method: "PUT",
        body: JSON.stringify({ name, email }),
      });

      const updatedUser = {
        ...currentUser,
        name: data.name,
        email: data.email,
      };

      // Save the new JWT in the existing login storage
      const storage = localStorage.getItem("token")
        ? localStorage
        : sessionStorage;

      storage.setItem("token", data.token);
      storage.setItem("user", JSON.stringify(updatedUser));

      setCurrentUser(updatedUser);
      setIsEditingProfile(false);

      setProfileMessage("Profile updated successfully!");
      setProfileMessageType("success");
    } catch (error) {
      setProfileMessage(error.message || "Unable to update profile.");
      setProfileMessageType("error");
    } finally {
      setProfileLoading(false);
    }
  };
  // CHANGE PASSWORD HANDLER
  const handleChangePassword = async (e) => {
    e.preventDefault();

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage("Please fill in all password fields.");
      setPasswordMessageType("error");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordMessage("New password must contain at least 8 characters.");
      setPasswordMessageType("error");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage("New passwords do not match.");
      setPasswordMessageType("error");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordMessage(
        "New password must be different from current password.",
      );
      setPasswordMessageType("error");
      return;
    }

    try {
      setPasswordLoading(true);
      setPasswordMessage("");

      const data = await chatApiRequest("/api/user/change-password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      setPasswordMessage(data?.message || "Password changed successfully!");

      setPasswordMessageType("success");

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      setPasswordMessage(error.message || "Unable to change password.");
      setPasswordMessageType("error");
    } finally {
      setPasswordLoading(false);
    }
  };

  // PROFILE SETTINGS
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
  });

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileMessageType, setProfileMessageType] = useState("");

  // CHANGE PASSWORD
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordMessageType, setPasswordMessageType] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    rememberMe: false,
  });

  // NAVIGATION
  const [activePage, setActivePage] = useState("Dashboard");

  // CHAT STATES
  const [currentChatId, setCurrentChatId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [failedPrompt, setFailedPrompt] = useState("");
  const [chatHistoryReady, setChatHistoryReady] = useState(false);
  const [historyError, setHistoryError] = useState("");
  // RENAME CHAT
  const [editingChatId, setEditingChatId] = useState(null);
  const [editedChatTitle, setEditedChatTitle] = useState("");
  const [renameLoading, setRenameLoading] = useState(false);

  // PROBLEM ANALYZER
  const [problem, setProblem] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  // TOKEN
  const getToken = () =>
    localStorage.getItem("token") || sessionStorage.getItem("token");

  // AUTHENTICATED API REQUEST WITH ERROR HANDLING
  const chatApiRequest = async (url, options = {}) => {
    const token = getToken();

    if (!token) {
      handleExpiredToken();
      throw new Error("Session expired. Please sign in again.");
    }

    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      // HANDLE EXPIRED SESSION
      if (response.status === 401) {
        handleExpiredToken();
        throw new Error("Session expired. Please sign in again.");
      }

      // READ SERVER RESPONSE
      const text = await response.text();

      let data = null;

      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error("Invalid response received from server.");
        }
      }

      // HANDLE SERVER ERRORS
      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            `Server error (${response.status}). Please try again.`,
        );
      }

      return data;
    } catch (error) {
      // HANDLE NETWORK ERRORS
      if (error instanceof TypeError) {
        throw new Error(
          "Unable to connect to server. Please check your internet or backend connection.",
        );
      }

      throw error;
    }
  };

  // RESTORE LOGIN SESSION
  useEffect(() => {
    const token = getToken();

    const user = localStorage.getItem("user") || sessionStorage.getItem("user");

    if (token && user) {
      try {
        setCurrentUser(JSON.parse(user));
      } catch {
        localStorage.removeItem("user");
        sessionStorage.removeItem("user");
      }
    }
  }, []);

  // HANDLE EXPIRED JWT
  const handleExpiredToken = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setCurrentUser(null);
    setCurrentChatId(null);
    setChatMessages([]);
    setConversations([]);
    setChatInput("");

    setMessage("Your session has expired. Please sign in again.");
    setMessageType("error");
  };

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // LOGIN AND SIGNUP
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setMessage("");
    setMessageType("");

    // VALIDATE FORM
    const validationError = validateAuthForm(formData, isSignup);

    if (validationError) {
      setMessage(validationError);
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";

      const requestData = isSignup
        ? {
            name: formData.name.trim(),
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
          }
        : {
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
          };

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const text = await response.text();

      let data = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("Invalid response received from server.");
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Authentication failed. Please try again.",
        );
      }

      // SIGNUP SUCCESS
      if (isSignup) {
        setMessage("Account created successfully! You can now sign in.");
        setMessageType("success");

        setFormData((prev) => ({
          ...prev,
          name: "",
          password: "",
          confirmPassword: "",
        }));

        setIsSignup(false);
      }

      // LOGIN SUCCESS
      else {
        if (!data.token) {
          throw new Error("JWT token was not received.");
        }

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        const storage = formData.rememberMe ? localStorage : sessionStorage;

        const userData = {
          userId: data.userId,
          name: data.name,
          email: data.email,
        };

        storage.setItem("token", data.token);
        storage.setItem("user", JSON.stringify(userData));

        setCurrentUser(userData);
        setActivePage("Dashboard");

        setCurrentChatId(null);
        setChatMessages([]);

        setMessage("");
        setMessageType("");
      }
    } catch (error) {
      setMessage(
        error instanceof TypeError
          ? "Unable to connect to server. Please check your connection."
          : error.message,
      );

      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  // LOAD ALL CONVERSATIONS FROM POSTGRESQL
  const loadConversations = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const data = await chatApiRequest("/api/chats");

      if (!Array.isArray(data)) {
        throw new Error("Invalid conversation data received.");
      }

      setConversations(data);
    } catch (error) {
      console.error("Unable to load conversations:", error);

      setHistoryError(
        error.message || "Unable to load chat history. Please try again.",
      );
    } finally {
      setHistoryLoading(false);
      setChatHistoryReady(true);
    }
  }, []);

  // LOAD CHAT HISTORY AFTER LOGIN
  useEffect(() => {
    if (currentUser) {
      loadConversations();
    }
  }, [currentUser, loadConversations]);

  // CREATE NEW CONVERSATION
  const createNewConversation = async () => {
    try {
      const data = await chatApiRequest("/api/chats", {
        method: "POST",
        body: JSON.stringify({
          title: "New Conversation",
        }),
      });

      if (!data?.id) {
        throw new Error("Chat ID was not returned by the server.");
      }

      setCurrentChatId(data.id);
      setChatMessages([]);
      setChatInput("");

      setActivePage("AI Assistant");

      await loadConversations();

      return data.id;
    } catch (error) {
      alert(error.message);
      return null;
    }
  };

  // OPEN EXISTING CONVERSATION
  const openConversation = async (chatId) => {
    try {
      setHistoryLoading(true);

      const data = await chatApiRequest(`/api/chats/${chatId}/messages`);

      setCurrentChatId(chatId);
      setChatMessages(Array.isArray(data) ? data : []);
      setChatInput("");

      setActivePage("AI Assistant");
    } catch (error) {
      alert("Unable to open conversation: " + error.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  // DELETE CONVERSATION
  const deleteConversation = async (chatId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?",
    );

    if (!confirmed) return;

    try {
      await chatApiRequest(`/api/chats/${chatId}`, {
        method: "DELETE",
      });

      setConversations((prev) => prev.filter((chat) => chat.id !== chatId));

      if (currentChatId === chatId) {
        setCurrentChatId(null);
        setChatMessages([]);
      }

      await loadConversations();
    } catch (error) {
      alert("Unable to delete conversation: " + error.message);
    }
  };
  const handleRenameChat = async (chatId) => {
    const title = editedChatTitle.trim();

    if (!title) {
      alert("Chat title cannot be empty.");
      return;
    }

    try {
      setRenameLoading(true);

      const updatedChat = await chatApiRequest(`/api/chats/${chatId}/rename`, {
        method: "PUT",
        body: JSON.stringify({ title }),
      });

      setConversations((prev) =>
        prev.map((chat) =>
          chat.id === chatId ? { ...chat, ...updatedChat } : chat,
        ),
      );

      setEditingChatId(null);
      setEditedChatTitle("");

      await loadConversations();
    } catch (error) {
      alert("Unable to rename conversation: " + error.message);
    } finally {
      setRenameLoading(false);
    }
  };

  // SEND MESSAGE TO GEMINI
  const sendMessage = async (e, retryPrompt = "") => {
    if (e) e.preventDefault();

    const prompt = (retryPrompt || chatInput).trim();
    const isRetry = Boolean(retryPrompt);

    if (!prompt || chatLoading) return;
    setFailedPrompt("");

    setChatLoading(true);
    if (!isRetry) {
      setChatInput("");

      const userMessage = {
        role: "user",
        content: prompt,
        createdAt: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, userMessage]);
    }

    try {
      let chatId = currentChatId;

      // AUTOMATICALLY CREATE CHAT IF NONE EXISTS
      if (!chatId) {
        const chatData = await chatApiRequest("/api/chats", {
          method: "POST",
          body: JSON.stringify({
            title:
              prompt.length > 45 ? prompt.substring(0, 45) + "..." : prompt,
          }),
        });

        chatId = chatData.id;

        if (!chatId) {
          throw new Error("Unable to create conversation.");
        }

        setCurrentChatId(chatId);
      }

      // SEND MESSAGE TO BACKEND
      const data = await chatApiRequest("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          prompt: prompt,
          chatId: chatId,
        }),
      });

      if (!data?.response) {
        throw new Error("The AI returned an empty response.");
      }

      const aiMessage = {
        role: "assistant",
        content: data.response,
        createdAt: new Date().toISOString(),
      };

      setChatMessages((prev) => [...prev, aiMessage]);

      await loadConversations();
    } catch (error) {
      setFailedPrompt(prompt);
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, something went wrong: ${error.message}`,
          error: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // PROBLEM ANALYZER
  const analyzeProblem = async (e) => {
    if (e) e.preventDefault();

    const problemText = problem.trim();

    if (!problemText || analyzing) return;

    setAnalyzing(true);
    setAnalysis("");
    setAnalysisError("");

    try {
      const data = await chatApiRequest("/api/ai/analyze", {
        method: "POST",
        body: JSON.stringify({
          problem: problemText,
        }),
      });

      if (!data?.response) {
        throw new Error("AI returned an empty analysis.");
      }

      setAnalysis(data.response);
    } catch (error) {
      setAnalysisError(error.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setCurrentUser(null);
    setCurrentChatId(null);
    setConversations([]);
    setChatMessages([]);
    setChatInput("");

    setActivePage("Dashboard");
    setIsSignup(false);
    setMessage("");

    setFormData({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      rememberMe: false,
    });
  };

  // LOGIN AND SIGNUP PAGE
  if (!currentUser) {
    return (
      <div className="login-container">
        <div className="login-left">
          <div className="logo">ResolveAI</div>

          <div className="welcome-text">
            <h1>{isSignup ? "Create account." : "Welcome back."}</h1>

            <p>
              {isSignup
                ? "Join ResolveAI and experience intelligent AI solutions."
                : "Sign in to continue your journey with intelligent AI solutions."}
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            {isSignup && (
              <div className="form-group">
                <label htmlFor="name">Full Name</label>

                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>

              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <div className="password-heading">
                <label htmlFor="password">Password</label>

                {!isSignup && (
                  <a
                    href="#forgot-password"
                    onClick={(e) => {
                      e.preventDefault();
                      setMessage("Password recovery coming soon!");
                      setMessageType("error");
                    }}
                  >
                    Forgot password?
                  </a>
                )}
              </div>

              <div className="password-input">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={8}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {isSignup && (
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>

                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  minLength={8}
                  required
                />
              </div>
            )}

            {!isSignup && (
              <div className="remember">
                <input
                  type="checkbox"
                  id="remember"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                />

                <label htmlFor="remember">Remember me</label>
              </div>
            )}

            {isSignup && (
              <div className="remember">
                <input type="checkbox" id="terms" required />

                <label htmlFor="terms">
                  I agree to the Terms and Conditions
                </label>
              </div>
            )}

            {message && (
              <p
                role="alert"
                style={{
                  color: messageType === "success" ? "green" : "red",
                  marginBottom: "12px",
                  fontSize: "13px",
                }}
              >
                {message}
              </p>
            )}

            <button type="submit" className="signin-button" disabled={loading}>
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create Account"
                  : "Sign In"}
            </button>

            <p className="signup-text">
              {isSignup
                ? "Already have an account? "
                : "Don't have an account? "}

              <button
                type="button"
                className="switch-button"
                onClick={() => {
                  setIsSignup(!isSignup);
                  setShowPassword(false);
                  setMessage("");
                  setMessageType("");
                }}
              >
                {isSignup ? "Sign In" : "Create account"}
              </button>
            </p>
          </form>

          <p className="footer-text">© 2026 ResolveAI. All rights reserved.</p>
        </div>

        <div className="login-right">
          <div className="glow-circle"></div>

          <div className="right-content">
            <span className="ai-badge">✦ AI POWERED PLATFORM</span>

            <h1>
              Think smarter.
              <br />
              Resolve faster.
            </h1>

            <p>
              Experience the power of intelligent automation. Let AI simplify
              your workflow and help you achieve more.
            </p>

            <div className="feature-card">
              <span>✦</span>

              <div>
                <h3>Intelligence meets simplicity</h3>
                <p>Your AI-powered journey starts here.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // DASHBOARD
  const renderDashboard = () => (
    <>
      <div className="dashboard-welcome">
        <span className="dashboard-tag">✦ YOUR AI WORKSPACE</span>

        <h1>Welcome back, {currentUser.name}! 👋</h1>

        <p>
          What would you like to solve today? Let AI help you think smarter and
          work faster.
        </p>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <span>✦</span>
          <h3>AI Assistant</h3>
          <p>Your intelligent AI companion.</p>
        </div>

        <div className="stat-card">
          <span>⌕</span>
          <h3>Problem Analyzer</h3>
          <p>Break complex problems into simpler steps.</p>
        </div>

        <div className="stat-card">
          <span>◷</span>
          <h3>Chat History</h3>
          <p>{conversations.length} saved conversations.</p>
        </div>
      </div>

      <div className="dashboard-main-card">
        <div>
          <span className="ai-badge-dashboard">✦ POWERED BY AI</span>

          <h2>Ready to resolve something?</h2>

          <p>
            Start a conversation or analyze a problem to discover smarter
            solutions.
          </p>

          <button className="primary-action" onClick={createNewConversation}>
            Start AI Assistant →
          </button>
        </div>

        <div className="dashboard-decoration">✦</div>
      </div>

      <h2 className="section-heading">Explore ResolveAI</h2>

      <div className="explore-grid">
        <button className="explore-card" onClick={createNewConversation}>
          <span>✦</span>
          <h3>AI Assistant</h3>
          <p>Ask questions and explore ideas.</p>
        </button>

        <button
          className="explore-card"
          onClick={() => setActivePage("Problem Analyzer")}
        >
          <span>⌕</span>
          <h3>Problem Analyzer</h3>
          <p>Understand and break down problems.</p>
        </button>

        <button
          className="explore-card"
          onClick={() => setActivePage("Chat History")}
        >
          <span>◷</span>
          <h3>Chat History</h3>
          <p>Review your conversations.</p>
        </button>
      </div>
    </>
  );

  // AI ASSISTANT
  const renderAssistant = () => (
    <div className="content-panel">
      <span className="dashboard-tag">✦ AI ASSISTANT</span>

      <h1>Your AI Assistant</h1>

      <p>
        Ask questions, explore ideas and get intelligent solutions powered by
        Gemini.
      </p>

      <div className="assistant-box">
        <div className="chat-toolbar">
          <button
            className="primary-action"
            onClick={createNewConversation}
            disabled={chatLoading}
          >
            + New Conversation
          </button>

          <span>
            {currentChatId
              ? `Conversation #${currentChatId}`
              : "New conversation"}
          </span>
        </div>

        <div className="chat-messages">
          {!chatHistoryReady ? (
            <p>Loading conversations...</p>
          ) : chatMessages.length === 0 ? (
            <div className="assistant-welcome">
              <span>✦</span>
              <h2>How can I help you today?</h2>
              <p>Ask anything. ResolveAI is ready to help.</p>
            </div>
          ) : (
            chatMessages.map((msg, index) => (
              <div
                key={msg.id || index}
                className={`chat-message ${
                  msg.role === "user" ? "user-message" : "ai-message"
                }`}
              >
                <div className="message-avatar">
                  {msg.role === "user" ? "U" : "✦"}
                </div>

                <div className="message-content">
                  <strong>{msg.role === "user" ? "You" : "ResolveAI"}</strong>

                  {msg.error ? (
                    <>
                      <p>{msg.content}</p>

                      {failedPrompt && index === chatMessages.length - 1 && (
                        <button
                          type="button"
                          onClick={(e) => sendMessage(e, failedPrompt)}
                          disabled={chatLoading}
                        >
                          {chatLoading ? "Retrying..." : "Retry"}
                        </button>
                      )}
                    </>
                  ) : (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  )}
                </div>
              </div>
            ))
          )}

          {chatLoading && (
            <div className="chat-message ai-message">
              <div className="message-avatar">✦</div>

              <div className="message-content">
                <strong>ResolveAI</strong>

                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <small>Gemini is thinking...</small>
              </div>
            </div>
          )}
        </div>

        <form className="assistant-input" onSubmit={sendMessage}>
          <input
            type="text"
            placeholder="Ask ResolveAI anything..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={chatLoading}
            required
          />

          <button type="submit" disabled={chatLoading || !chatInput.trim()}>
            {chatLoading ? "..." : "↑"}
          </button>
        </form>

        <p className="demo-note">✦ Powered by Google Gemini</p>
      </div>
    </div>
  );

  // PROBLEM ANALYZER
  const renderAnalyzer = () => (
    <div className="content-panel">
      <span className="dashboard-tag">✦ INTELLIGENT ANALYSIS</span>

      <h1>Problem Analyzer</h1>

      <p>
        Describe your problem and let ResolveAI identify its root cause and
        recommend intelligent solutions.
      </p>

      <div className="analyzer-box">
        <label htmlFor="problem">Describe your problem</label>

        <textarea
          id="problem"
          placeholder="Explain the problem you are facing..."
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          disabled={analyzing}
        />

        <button
          className="primary-action"
          disabled={!problem.trim() || analyzing}
          onClick={analyzeProblem}
        >
          {analyzing ? "Analyzing..." : "✦ Analyze Problem →"}
        </button>

        <p className="demo-note">✦ Powered by Google Gemini AI</p>

        {analysisError && <div className="analysis-error">{analysisError}</div>}
      </div>

      {analyzing && (
        <div className="analysis-loading">
          <div className="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
          </div>

          <p>Gemini is analyzing your problem...</p>

          <small>Identifying root causes and preparing solutions.</small>
        </div>
      )}

      {analysis && (
        <div className="analysis-result">
          <div className="analysis-header">
            <div>
              <span className="dashboard-tag">✦ AI GENERATED REPORT</span>

              <h2>Analysis Results</h2>
            </div>

            <button
              className="clear-button"
              onClick={() => {
                setAnalysis("");
                setAnalysisError("");
                setProblem("");
              }}
            >
              Clear
            </button>
          </div>

          <div className="analysis-content">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => <h1 className="md-h1">{children}</h1>,
                h2: ({ children }) => <h2 className="md-h2">{children}</h2>,
                h3: ({ children }) => <h3 className="md-h3">{children}</h3>,
                p: ({ children }) => <p className="md-paragraph">{children}</p>,
                ul: ({ children }) => <ul className="md-list">{children}</ul>,
                ol: ({ children }) => <ol className="md-list">{children}</ol>,
                li: ({ children }) => <li>{children}</li>,
                pre: ({ children }) => (
                  <pre className="md-code-block">{children}</pre>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="md-quote">{children}</blockquote>
                ),
              }}
            >
              {analysis}
            </ReactMarkdown>
          </div>

          <div className="analysis-footer">
            ✦ Generated by ResolveAI using Google Gemini
          </div>
        </div>
      )}
    </div>
  );

  // CHAT HISTORY
  const renderHistory = () => (
    <div className="content-panel">
      <span className="dashboard-tag">✦ YOUR ACTIVITY</span>

      <h1>Chat History</h1>

      <p>Your previous ResolveAI conversations.</p>

      <button className="primary-action" onClick={createNewConversation}>
        + New Conversation
      </button>

      {historyLoading ? (
        <p>Loading conversations...</p>
      ) : historyError ? (
        <div className="analysis-error">
          <p>{historyError}</p>

          <button className="primary-action" onClick={loadConversations}>
            Try Again
          </button>
        </div>
      ) : conversations.length === 0 ? (
        <div className="empty-state">
          <span>◷</span>

          <h2>No conversations yet</h2>

          <p>
            Start chatting with ResolveAI to build your conversation history.
          </p>
        </div>
      ) : (
        <div className="history-list">
          {conversations.map((chat) => (
            <div className="history-card" key={chat.id}>
              <span>✦</span>

              <div>
                {editingChatId === chat.id ? (
                  <input
                    type="text"
                    value={editedChatTitle}
                    onChange={(e) => setEditedChatTitle(e.target.value)}
                    placeholder="Enter chat title"
                    disabled={renameLoading}
                  />
                ) : (
                  <h3>{chat.title}</h3>
                )}

                <small>
                  {chat.updatedAt
                    ? new Date(chat.updatedAt).toLocaleString()
                    : new Date(chat.createdAt).toLocaleString()}
                </small>
              </div>

              {editingChatId === chat.id ? (
                <>
                  <button
                    onClick={() => handleRenameChat(chat.id)}
                    disabled={renameLoading}
                  >
                    {renameLoading ? "Saving..." : "Save"}
                  </button>

                  <button
                    onClick={() => {
                      setEditingChatId(null);
                      setEditedChatTitle("");
                    }}
                    disabled={renameLoading}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setEditingChatId(chat.id);
                      setEditedChatTitle(chat.title);
                    }}
                  >
                    Rename
                  </button>

                  <button onClick={() => openConversation(chat.id)}>
                    Open →
                  </button>

                  <button
                    className="clear-button"
                    onClick={() => deleteConversation(chat.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // SETTINGS
  // SETTINGS
  const renderSettings = () => (
    <div className="content-panel">
      <span className="dashboard-tag">✦ ACCOUNT</span>

      <h1>Settings</h1>
      <p>Manage your ResolveAI account information.</p>

      {/* PROFILE SETTINGS */}
      <div className="settings-card">
        <h3>Profile Information</h3>

        {profileMessage && (
          <p
            style={{
              color: profileMessageType === "success" ? "green" : "red",
            }}
          >
            {profileMessage}
          </p>
        )}

        {!isEditingProfile ? (
          <>
            <div className="profile-detail">
              <span>Full Name</span>
              <strong>{currentUser?.name}</strong>
            </div>

            <div className="profile-detail">
              <span>Email Address</span>
              <strong>{currentUser?.email}</strong>
            </div>

            <button
              onClick={() => {
                setProfileForm({
                  name: currentUser?.name || "",
                  email: currentUser?.email || "",
                });
                setProfileMessage("");
                setIsEditingProfile(true);
              }}
            >
              Edit Profile
            </button>
          </>
        ) : (
          <form onSubmit={handleProfileUpdate}>
            <div className="profile-detail">
              <label>Full Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    name: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="profile-detail">
              <label>Email Address</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    email: e.target.value,
                  })
                }
                required
              />
            </div>

            <button type="submit" disabled={profileLoading}>
              {profileLoading ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsEditingProfile(false);
                setProfileMessage("");
              }}
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {/* CHANGE PASSWORD */}
      <div className="settings-card">
        <h3>Change Password</h3>

        <p>Keep your account secure by updating your password.</p>

        {passwordMessage && (
          <p
            style={{
              color: passwordMessageType === "success" ? "green" : "red",
            }}
          >
            {passwordMessage}
          </p>
        )}

        <form onSubmit={handleChangePassword}>
          {/* CURRENT PASSWORD */}
          <div className="profile-detail">
            <label>Current Password</label>

            <input
              type={showCurrentPassword ? "text" : "password"}
              placeholder="Enter current password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  currentPassword: e.target.value,
                })
              }
              required
            />

            <button
              type="button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
            >
              {showCurrentPassword ? "Hide" : "Show"}
            </button>
          </div>

          {/* NEW PASSWORD */}
          <div className="profile-detail">
            <label>New Password</label>

            <input
              type={showNewPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  newPassword: e.target.value,
                })
              }
              minLength={8}
              required
            />

            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
            >
              {showNewPassword ? "Hide" : "Show"}
            </button>
          </div>

          {/* CONFIRM PASSWORD */}
          <div className="profile-detail">
            <label>Confirm New Password</label>

            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({
                  ...passwordForm,
                  confirmPassword: e.target.value,
                })
              }
              required
            />

            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? "Hide" : "Show"}
            </button>
          </div>

          <button type="submit" disabled={passwordLoading}>
            {passwordLoading ? "Updating..." : "Change Password"}
          </button>
        </form>
      </div>
    </div>
  );

  // PAGE ROUTING
  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return renderDashboard();

      case "AI Assistant":
        return renderAssistant();

      case "Problem Analyzer":
        return renderAnalyzer();

      case "Chat History":
        return renderHistory();

      case "Settings":
        return renderSettings();

      default:
        return renderDashboard();
    }
  };

  // MAIN DASHBOARD
  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">ResolveAI</div>

        <p className="sidebar-label">MENU</p>

        <nav className="sidebar-nav">
          {[
            { name: "Dashboard", icon: "▦" },
            { name: "AI Assistant", icon: "✦" },
            { name: "Problem Analyzer", icon: "⌕" },
            { name: "Chat History", icon: "◷" },
            { name: "Settings", icon: "⚙" },
          ].map((item) => (
            <button
              key={item.name}
              className={
                activePage === item.name ? "nav-item active" : "nav-item"
              }
              onClick={() => {
                setActivePage(item.name);

                if (item.name === "Chat History") {
                  loadConversations();
                }
              }}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>

            <div className="user-details">
              <strong>{currentUser.name}</strong>
              <span>Member</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <h2>{activePage}</h2>
            <p>Your personal intelligent workspace</p>
          </div>

          <div className="header-user">
            <span>✦</span>

            <div>
              <strong>{currentUser.name}</strong>
              <small>Online</small>
            </div>
          </div>
        </header>

        <section className="dashboard-body">{renderPage()}</section>
      </main>
    </div>
  );
}

export default App;
