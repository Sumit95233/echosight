import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import {
  analyzeCsvFile,
  analyzeProductUrl,
  analyzeRawText,
  analyzeSocialQuery,
  checkHealth,
  deleteJobById,
  fetchHistory,
  fetchJobById,
  fetchModelMetrics,
} from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [apiOnline, setApiOnline] = useState(null);
  const [modelMetrics, setModelMetrics] = useState(null);
  const [currentData, setCurrentData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');

  const [jobs, setJobs] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const refreshSystemStatus = useCallback(async () => {
    try {
      const health = await checkHealth();
      setApiOnline(health?.status === 'ok');
    } catch {
      setApiOnline(false);
    }

    try {
      const metrics = await fetchModelMetrics();
      setModelMetrics(metrics);
    } catch {
      // Metrics endpoint may be temporarily unreachable while API is offline.
    }
  }, []);

  const loadHistory = useCallback(async (autoOpenLatest = false) => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const list = await fetchHistory(50);
      const safeList = Array.isArray(list) ? list : [];
      setJobs(safeList);
      if (autoOpenLatest && safeList.length > 0) {
        try {
          const latest = await fetchJobById(safeList[0].id);
          setCurrentData(latest);
        } catch {
          // Keep empty state gracefully if latest job fails to load.
        }
      }
    } catch (err) {
      setHistoryError(err.message || 'Could not load saved history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSystemStatus();
    loadHistory(true);
  }, [refreshSystemStatus, loadHistory]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory(false);
    }
  }, [activeTab, loadHistory]);

  const executeAnalysis = async (label, action) => {
    setLoading(true);
    setStatusText(label);
    setError('');
    try {
      const result = await action();
      setCurrentData(result);
      setApiOnline(true);
      loadHistory(false);
    } catch (err) {
      setError(err.message || 'Analysis failed. Verify the FastAPI server is running.');
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handleOpenJob = async (jobId) => {
    setActiveTab('dashboard');
    await executeAnalysis('Loading saved report from SQLite...', () => fetchJobById(jobId));
  };

  const handleDeleteJob = async (jobId) => {
    setHistoryError('');
    try {
      await deleteJobById(jobId);
      setJobs((prev) => prev.filter((job) => job.id !== jobId));
      if (currentData?.job_id === jobId) {
        setCurrentData(null);
      }
    } catch (err) {
      setHistoryError(err.message || 'Failed to delete analysis job.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        apiOnline={apiOnline}
        modelMetrics={modelMetrics}
        activeJobId={currentData?.job_id}
      />

      {activeTab === 'dashboard' ? (
        <Dashboard
          data={currentData}
          loading={loading}
          statusText={statusText}
          error={error}
          onAnalyzeProduct={(url, maxItems) =>
            executeAnalysis('Scraping product reviews & scoring sentiment...', () =>
              analyzeProductUrl(url, maxItems)
            )
          }
          onAnalyzeSocial={(query, platform, maxItems) =>
            executeAnalysis(`Scanning ${platform} posts for "${query}"...`, () =>
              analyzeSocialQuery(query, platform, maxItems)
            )
          }
          onAnalyzeText={(title, texts) =>
            executeAnalysis('Running hybrid VADER + TF-IDF classification...', () =>
              analyzeRawText(title, texts)
            )
          }
          onAnalyzeCsv={(file) =>
            executeAnalysis(`Parsing ${file.name} & classifying rows...`, () =>
              analyzeCsvFile(file)
            )
          }
        />
      ) : (
        <History
          jobs={jobs}
          loading={historyLoading}
          error={historyError}
          onRefresh={() => loadHistory(false)}
          onOpenJob={handleOpenJob}
          onDeleteJob={handleDeleteJob}
        />
      )}

      <footer className="border-t border-slate-400/10 py-5 text-center text-xs text-slate-500">
        EchoSight · FastAPI · NLTK VADER + scikit-learn TF-IDF/LogReg · SQLite · React,
        Tailwind CSS &amp; Recharts
      </footer>
    </div>
  );
}
