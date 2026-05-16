import React, { useState, useEffect, useCallback } from 'react';
import { getValidationRules, toggleRule, bulkToggleRules, logout } from '../utils/api';

export default function Dashboard({ user, onLogout, addToast }) {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState({}); // id → true
  const [bulkLoading, setBulkLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [dialog, setDialog] = useState(null); // { message, onConfirm }

  // ── Stats ──────────────────────────────────────────────────────────
  const total = rules.length;
  const activeCount = rules.filter(r => r.active).length;
  const inactiveCount = total - activeCount;

  // ── Fetch Rules ────────────────────────────────────────────────────
  const fetchRules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getValidationRules();
      setRules(res.data.rules);
      setFetched(true);
      addToast(`Loaded ${res.data.rules.length} validation rules`, 'success');
    } catch (err) {
      addToast('Failed to fetch validation rules. Check your connection.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  // Auto-fetch on mount
  useEffect(() => { fetchRules(); }, [fetchRules]);

  // ── Toggle Single ──────────────────────────────────────────────────
  const handleToggle = async (rule) => {
    setToggling(prev => ({ ...prev, [rule.id]: true }));
    try {
      await toggleRule(rule.id, !rule.active);
      setRules(prev => prev.map(r => r.id === rule.id ? { ...r, active: !r.active } : r));
      addToast(
        `"${rule.name}" ${!rule.active ? 'activated' : 'deactivated'} successfully`,
        'success'
      );
    } catch (err) {
      addToast(`Failed to update "${rule.name}"`, 'error');
    } finally {
      setToggling(prev => ({ ...prev, [rule.id]: false }));
    }
  };

  // ── Bulk Toggle ────────────────────────────────────────────────────
  const handleBulk = (active) => {
    const ids = rules.map(r => r.id);
    const label = active ? 'activate' : 'deactivate';
    setDialog({
      message: `This will ${label} all ${total} validation rules. Confirm?`,
      onConfirm: async () => {
        setDialog(null);
        setBulkLoading(true);
        try {
          const res = await bulkToggleRules(ids, active);
          setRules(prev => prev.map(r => ({ ...r, active })));
          addToast(`${res.data.succeeded}/${total} rules ${label}d successfully`, 'success');
        } catch (err) {
          addToast(`Bulk ${label} failed. Please try again.`, 'error');
        } finally {
          setBulkLoading(false);
        }
      },
    });
  };

  // ── Deploy ─────────────────────────────────────────────────────────
  const handleDeploy = () => {
    setDialog({
      message: 'Deploy all pending changes to your Salesforce org? This action is live.',
      onConfirm: async () => {
        setDialog(null);
        addToast('Changes already deployed — Tooling API applies updates instantly!', 'info');
      },
    });
  };

  // ── Logout ─────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await logout();
    onLogout();
  };

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'SF';

  return (
    <>
      {/* ── Header ── */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">⚡</div>
          <span className="logo-text">SF <span>Validator</span></span>
        </div>
        <div className="header-right">
          {user && (
            <div className="user-chip">
              <div className="user-avatar">{initials}</div>
              <span className="user-name">{user.name || user.username}</span>
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* ── Dashboard Body ── */}
      <div className="dashboard">
        <div className="dashboard-header">
          <div>
            <h1 className="page-title">Validation Rules</h1>
            <p className="page-subtitle">Account Object · Salesforce Org</p>
          </div>
          <div className="toolbar">
            <button className="btn btn-ghost" onClick={fetchRules} disabled={loading}>
              {loading ? '↻ Fetching...' : '↻ Refresh'}
            </button>
            <button className="btn btn-success btn-sm" onClick={() => handleBulk(true)} disabled={!fetched || bulkLoading}>
              ✓ Enable All
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => handleBulk(false)} disabled={!fetched || bulkLoading}>
              ✕ Disable All
            </button>
            <button className="btn btn-primary" onClick={handleDeploy} disabled={!fetched}>
              🚀 Deploy
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-icon blue">📋</div>
            <div>
              <div className="stat-value">{total}</div>
              <div className="stat-label">Total Rules</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✓</div>
            <div>
              <div className="stat-value" style={{ color: 'var(--accent-green)' }}>{activeCount}</div>
              <div className="stat-label">Active</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon red">✕</div>
            <div>
              <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{inactiveCount}</div>
              <div className="stat-label">Inactive</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple">⚙</div>
            <div>
              <div className="stat-value" style={{ color: 'var(--accent2)', fontSize: 18 }}>
                {user?.orgId ? user.orgId.slice(0, 8) + '…' : '—'}
              </div>
              <div className="stat-label">Org ID</div>
            </div>
          </div>
        </div>

        {/* ── Rules Table ── */}
        <div className="rules-container">
          <div className="rules-topbar">
            <div className="rules-title">
              Validation Rules
              <span className="count-badge">{total} rules</span>
            </div>
            <div className="rules-actions">
              {bulkLoading && <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>Applying bulk changes...</span>}
            </div>
          </div>

          <table className="rules-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Rule Name</th>
                <th>Error Message</th>
                <th>Status</th>
                <th>Toggle</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="loading-row">
                  <td colSpan={5}>
                    <div className="spinner" />
                    <p style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                      Fetching rules via Tooling API...
                    </p>
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <div className="empty-icon">📭</div>
                      <p>No validation rules found. Click "Refresh" to load from your org.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                rules.map((rule, idx) => (
                  <tr key={rule.id}>
                    <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td>
                      <div className="rule-name">{rule.name}</div>
                      {rule.description && (
                        <div className="rule-desc">{rule.description.slice(0, 60)}{rule.description.length > 60 ? '…' : ''}</div>
                      )}
                    </td>
                    <td>
                      {rule.errorMessage ? (
                        <span className="rule-error">
                          {rule.errorMessage.slice(0, 50)}{rule.errorMessage.length > 50 ? '…' : ''}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge ${rule.active ? 'active' : 'inactive'}`}>
                        <span className="status-dot" />
                        {rule.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <label className="toggle" title={rule.active ? 'Deactivate rule' : 'Activate rule'}>
                        <input
                          type="checkbox"
                          checked={rule.active}
                          disabled={!!toggling[rule.id]}
                          onChange={() => handleToggle(rule)}
                        />
                        <span className="toggle-slider" />
                      </label>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Confirm Dialog ── */}
      {dialog && (
        <div className="overlay" onClick={() => setDialog(null)}>
          <div className="dialog" onClick={e => e.stopPropagation()}>
            <div className="dialog-title">Confirm Action</div>
            <p className="dialog-body">{dialog.message}</p>
            <div className="dialog-actions">
              <button className="btn btn-ghost" onClick={() => setDialog(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={dialog.onConfirm}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
