import React, { useState, useEffect } from 'react';
import './styles/globals.css';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import { useToast, ToastContainer } from './components/Toast';
import { getMe } from './utils/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toasts, addToast } = useToast();

  // Check session on mount
  useEffect(() => {
    getMe()
      .then(res => {
        if (res.data.authenticated) setUser(res.data.user);
      })
      .catch(() => {}) // not authenticated
      .finally(() => setLoading(false));

    // Check login param
    const params = new URLSearchParams(window.location.search);
    if (params.get('login') === 'success') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const handleLogout = () => {
    setUser(null);
    addToast('Logged out successfully', 'info');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
            Initializing...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      <div className="content-layer">
        {user ? (
          <Dashboard user={user} onLogout={handleLogout} addToast={addToast} />
        ) : (
          <LoginPage />
        )}
      </div>
      <ToastContainer toasts={toasts} />
    </div>
  );
}
