import React, { useEffect, useState } from "react";

export default function LoginPage() {
  const [error, setError] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "error") {
      setError(true);
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const handleLogin = () => {
    window.location.href = `${process.env.REACT_APP_API_URL || "http://localhost:5000"}/auth/login`;
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">⚡</div>

        <h1 className="login-title">
          SF <span>Validator</span>
        </h1>

        <p className="login-desc">
          Manage your Salesforce Account validation rules from one elegant
          interface. Activate, deactivate, and deploy — instantly.
        </p>

        <div className="login-features">
          {[
            "View all Account validation rules in real-time",
            "Toggle rules active/inactive with one click",
            "Bulk enable or disable all rules at once",
            "Deploy changes directly to your Salesforce org",
            "Powered by Tooling API + OAuth 2.0",
          ].map((f, i) => (
            <div key={i} className="login-feature">
              <span className="feature-dot" />
              <span>{f}</span>
            </div>
          ))}
        </div>

        <button
          className="btn btn-sf"
          style={{ width: "100%", justifyContent: "center" }}
          onClick={handleLogin}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />
          </svg>
          Connect to Salesforce
        </button>

        {error && (
          <div className="login-error">
            Authentication failed. Please check your Connected App credentials
            and try again.
          </div>
        )}

        <p
          style={{
            marginTop: 24,
            fontSize: 12,
            color: "var(--text-muted)",
            fontFamily: "var(--font-mono)",
          }}
        >
          Uses OAuth 2.0 Web Server Flow · No passwords stored
        </p>
      </div>
    </div>
  );
}
