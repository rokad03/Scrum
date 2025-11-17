import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from "react-router-dom";
import Normal from "./pages/Normal";
import Handoff from "./pages/Handoff";
import Scrum from "./pages/Scrum";
import Suggestion from "./pages/Suggestion";
import "./App.css";

function App() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
  }, [darkMode]);

  // ⭐ FIX: Add/remove class on body
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add("dark-mode");
    } else {
      document.body.classList.remove("dark-mode");
    }
  }, [darkMode]);

  return (
    <Router>
      <div className="app-container">

        {/* Top bar */}
        <div className="top-bar">
          <h1 className="heading">📝 Shared Notes</h1>

          <button 
            className="toggle-btn"
            onClick={() => setDarkMode(prev => !prev)}
          >
            {darkMode ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>

        {/* Navigation */}
        <nav className="navbar">
          <Link className="nav-button" to="/normal">Normal</Link>
          <Link className="nav-button" to="/handoff">Handoff</Link>
          <Link className="nav-button" to="/scrum">Scrum</Link>
          <Link className="nav-button" to="/suggestion">Suggestion ❤️</Link>
        </nav>

        {/* Routes */}
        <Routes>
          <Route path="/normal" element={<Normal />} />
          <Route path="/handoff" element={<Handoff />} />
          <Route path="/scrum" element={<Scrum />} />
          <Route path="/suggestion" element={<Suggestion />} />
          <Route path="*" element={<Navigate to="/normal" replace />} />
        </Routes>

      </div>
    </Router>
  );
}

export default App;
