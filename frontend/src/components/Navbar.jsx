import { Activity, Clock, LayoutDashboard } from 'lucide-react';

export default function Navbar({ activePage, onNavigate, health }) {
  const isOnline = health?.status === 'ok';
  const statusClass = health === null ? '' : isOnline ? 'online' : 'offline';
  const statusLabel =
    health === null
      ? 'Connecting...'
      : isOnline
        ? health.model_loaded
          ? 'API Online · Model Ready'
          : 'API Online'
        : 'API Offline';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Activity size={18} />
          </div>
          <div>
            <div>EchoSight</div>
            <div className="brand-tag">Sentiment Intelligence</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-tab ${activePage === 'dashboard' ? 'active' : ''}`}
            onClick={() => onNavigate('dashboard')}
          >
            <LayoutDashboard size={15} />
            Dashboard
          </button>
          <button
            type="button"
            className={`nav-tab ${activePage === 'history' ? 'active' : ''}`}
            onClick={() => onNavigate('history')}
          >
            <Clock size={15} />
            History
          </button>
        </nav>

        <div className={`status-pill ${statusClass}`} title="Backend API status">
          <span className="status-dot" />
          <span>{statusLabel}</span>
        </div>
      </div>
    </header>
  );
}
