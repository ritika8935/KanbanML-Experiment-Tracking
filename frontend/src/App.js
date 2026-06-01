import React, { useState } from 'react';
import Board from './pages/Board';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import './App.css';

const NAV = [
  { id: 'board',     label: '⬛ Board' },
  { id: 'dashboard', label: '📊 Dashboard' },
  { id: 'settings',  label: '⚙️  Settings' },
];

export default function App() {
  const [page, setPage] = useState('board');
  const [toast, setToast]   = useState(null);

  const showToast = (msg, type='info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-logo">
          <span className="logo-box">KML</span>
          <span className="logo-text">KanbanML</span>
          <span className="logo-sub">AI/ML Project Board</span>
        </div>
        <nav className="app-nav">
          {NAV.map(n => (
            <button
              key={n.id}
              className={`nav-btn ${page === n.id ? 'active' : ''}`}
              onClick={() => setPage(n.id)}
            >{n.label}</button>
          ))}
        </nav>
        <a href="http://localhost:5001" target="_blank" rel="noreferrer" className="mlflow-link">
          🔬 MLflow UI
        </a>
      </header>

      <main className="app-main">
        {page === 'board'     && <Board     showToast={showToast} />}
        {page === 'dashboard' && <Dashboard showToast={showToast} />}
        {page === 'settings'  && <Settings  showToast={showToast} />}
      </main>

      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
      )}
    </div>
  );
}
