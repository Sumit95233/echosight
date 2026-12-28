import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import {
  analyzeTarget,
  deleteAnalysis,
  getAnalysisById,
  getHealth,
  getHistory,
  getSampleAnalysis,
} from './services/api';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [health, setHealth] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const checkHealth = useCallback(async () => {
    try {
      const data = await getHealth();
      setHealth(data);
    } catch {
      setHealth({ status: 'offline', model_loaded: false });
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await getHistory(50, 0);
      setHistoryItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load analysis history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => clearInterval(timer);
  }, [checkHealth]);

  useEffect(() => {
    if (activePage === 'history') {
      loadHistory();
    }
  }, [activePage, loadHistory]);

  const handleAnalyze = async (payload) => {
    setAnalyzing(true);
    setAnalysisError('');
    try {
      const result = await analyzeTarget(payload);
      setAnalysis(result);
      checkHealth();
    } catch (err) {
      setAnalysisError(err.message || 'Analysis failed. Verify the backend is running.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadSample = async () => {
    setAnalyzing(true);
    setAnalysisError('');
    try {
      const result = await getSampleAnalysis(60);
      setAnalysis(result);
      checkHealth();
    } catch (err) {
      setAnalysisError(err.message || 'Failed to load sample dataset.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleOpenHistory = async (id) => {
    setAnalysisError('');
    setAnalyzing(true);
    setActivePage('dashboard');
    try {
      const detail = await getAnalysisById(id);
      setAnalysis(detail);
    } catch (err) {
      setAnalysisError(err.message || `Could not open run #${id}.`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteHistory = async (id) => {
    setHistoryError('');
    try {
      await deleteAnalysis(id);
      setHistoryItems((prev) => prev.filter((item) => item.id !== id));
      if (analysis?.id === id) {
        setAnalysis(null);
      }
    } catch (err) {
      setHistoryError(err.message || `Could not delete run #${id}.`);
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        health={health}
      />

      {activePage === 'dashboard' ? (
        <Dashboard
          analysis={analysis}
          loading={analyzing}
          error={analysisError}
          onAnalyze={handleAnalyze}
          onLoadSample={handleLoadSample}
        />
      ) : (
        <History
          items={historyItems}
          loading={historyLoading}
          error={historyError}
          onRefresh={loadHistory}
          onOpen={handleOpenHistory}
          onDelete={handleDeleteHistory}
        />
      )}

      <footer className="footer-note">
        EchoSight · FastAPI · TF-IDF + Logistic Regression · SQLite · React &amp; Recharts
      </footer>
    </div>
  );
}
