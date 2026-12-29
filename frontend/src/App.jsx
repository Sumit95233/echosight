import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import BrandMark from './components/BrandMark';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import AuthPage from './pages/AuthPage';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Compare = lazy(() => import('./pages/Compare'));
const History = lazy(() => import('./pages/History'));
import {
  analyzeCsvFile,
  analyzeProductUrl,
  analyzeRawText,
  analyzeSocialQuery,
  checkHealth,
  compareEntities,
  deleteJobById,
  downloadExportCsv,
  fetchHistory,
  fetchJobById,
  fetchModelMetrics,
  retrainModel,
} from './services/api';

function EchoSightWorkspace({ notify }) {
  const { user, initializing, isAuthenticated, logout } = useAuth();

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

  const [exportingId, setExportingId] = useState(null);
  const [retraining, setRetraining] = useState(false);
  const [compareResult, setCompareResult] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState('');
  const [compareSeedJobId, setCompareSeedJobId] = useState(null);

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
      // Metrics endpoint may be briefly unreachable while API is offline.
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
          // Leave clean empty state if latest job fails to load.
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
  }, [refreshSystemStatus]);

  useEffect(() => {
    if (isAuthenticated) {
      setCurrentData(null);
      setCompareResult(null);
      setCompareError('');
      setCompareSeedJobId(null);
      setJobs([]);
      setError('');
      setActiveTab('dashboard');
      loadHistory(true);
    } else {
      setCurrentData(null);
      setCompareResult(null);
      setCompareError('');
      setCompareSeedJobId(null);
      setJobs([]);
      setError('');
    }
  }, [isAuthenticated, user?.id, loadHistory]);

  useEffect(() => {
    if (isAuthenticated && (activeTab === 'history' || activeTab === 'compare')) {
      loadHistory(false);
    }
  }, [isAuthenticated, activeTab, loadHistory]);

  const executeAnalysis = async (label, action, successMsg) => {
    setLoading(true);
    setStatusText(label);
    setError('');
    try {
      const result = await action();
      setCurrentData(result);
      setApiOnline(true);
      loadHistory(false);
      if (result?.notice) {
        notify({ type: 'info', text: result.notice });
      } else if (successMsg) {
        const count = result?.kpis?.total_items;
        notify({
          type: 'success',
          text: count != null ? `${successMsg} (${count} analyzed)` : successMsg,
        });
      }
    } catch (err) {
      const msg = err.message || 'Analysis failed. Verify the FastAPI server is running.';
      setError(msg);
      notify({ type: 'error', text: msg });
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const handleOpenJob = async (jobId) => {
    setActiveTab('dashboard');
    await executeAnalysis('Loading saved report...', () => fetchJobById(jobId));
  };

  const handleCompareFromHistory = (jobId) => {
    setCompareSeedJobId(jobId);
    setCompareError('');
    setActiveTab('compare');
  };

  const handleRunCompare = async (payload) => {
    setCompareLoading(true);
    setCompareError('');
    try {
      const res = await compareEntities(payload);
      setCompareResult(res);
      setApiOnline(true);
      if (payload.save_new_jobs) {
        loadHistory(false);
      }
      notify({
        type: 'success',
        text: `Comparison complete: ${res.comparison?.winner_label || 'Done'}.`,
      });
    } catch (err) {
      const msg = err.message || 'Comparison failed. Please check both contenders.';
      setCompareError(msg);
      notify({ type: 'error', text: msg });
    } finally {
      setCompareLoading(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    setHistoryError('');
    try {
      await deleteJobById(jobId);
      setJobs((prev) => prev.filter((job) => job.id !== jobId));
      if (currentData?.job_id === jobId) {
        setCurrentData(null);
      }
      notify({ type: 'info', text: 'Analysis record deleted.' });
    } catch (err) {
      const msg = err.message || 'Failed to delete analysis record.';
      setHistoryError(msg);
      notify({ type: 'error', text: msg });
    }
  };

  const handleExportCsv = async (jobId, sourceLabel) => {
    setExportingId(jobId);
    try {
      const filename = await downloadExportCsv(jobId, sourceLabel);
      notify({ type: 'success', text: `Exported ${filename}` });
    } catch (err) {
      notify({ type: 'error', text: err.message || 'CSV export failed.' });
    } finally {
      setExportingId(null);
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      const updated = await retrainModel();
      setModelMetrics(updated);
      notify({
        type: 'success',
        text: `Model retrained (${Math.round(updated.accuracy * 100)}% accuracy, ${Math.round(updated.f1_macro * 100)}% F1).`,
      });
    } catch (err) {
      notify({ type: 'error', text: err.message || 'Model retraining failed.' });
    } finally {
      setRetraining(false);
    }
  };

  if (initializing) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-4">
        <BrandMark size="lg" />
        <div className="flex items-center gap-2 font-mono text-xs text-[#D6CFC5]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E8B86D]" aria-hidden="true" />
          Initializing EchoSight workspace...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage apiOnline={apiOnline} modelMetrics={modelMetrics} />;
  }

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          apiOnline={apiOnline}
          modelMetrics={modelMetrics}
          activeJobId={currentData?.job_id}
          activeJobLabel={currentData?.source_label}
          onExportCsv={handleExportCsv}
          exporting={exportingId === currentData?.job_id && exportingId !== null}
          onRetrain={handleRetrain}
          retraining={retraining}
          user={user}
          onLogout={logout}
        />

        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center py-20 font-mono text-xs text-[#A8A095]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#E8B86D]" aria-hidden="true" />
              Loading view...
            </div>
          }
        >
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <Dashboard
              key="dashboard"
              data={currentData}
              onNotify={notify}
              loading={loading}
              statusText={statusText}
              error={error}
              onAnalyzeProduct={(url, maxItems) =>
                executeAnalysis(
                  'Scraping product reviews & scoring polarity...',
                  () => analyzeProductUrl(url, maxItems),
                  'Product review analysis complete.'
                )
              }
              onAnalyzeSocial={(query, platform, maxItems) =>
                executeAnalysis(
                  `Scanning ${platform} mentions for "${query}"...`,
                  () => analyzeSocialQuery(query, platform, maxItems),
                  `Social analysis complete for "${query}".`
                )
              }
              onAnalyzeText={(title, texts) =>
                executeAnalysis(
                  'Scoring text batch with VADER + TF-IDF...',
                  () => analyzeRawText(title, texts),
                  'Text batch analyzed and saved.'
                )
              }
              onAnalyzeCsv={(file) =>
                executeAnalysis(
                  `Parsing ${file.name} & classifying records...`,
                  () => analyzeCsvFile(file),
                  `CSV analysis complete for ${file.name}.`
                )
              }
            />
          ) : activeTab === 'compare' ? (
            <Compare
              key="compare"
              jobs={jobs}
              seedJobId={compareSeedJobId}
              onClearSeed={() => setCompareSeedJobId(null)}
              result={compareResult}
              loading={compareLoading}
              error={compareError}
              onRunCompare={handleRunCompare}
              onOpenJob={handleOpenJob}
              onExportCsv={handleExportCsv}
              exportingId={exportingId}
              onNotify={notify}
            />
          ) : (
            <History
              key="history"
              jobs={jobs}
              loading={historyLoading}
              error={historyError}
              onRefresh={() => loadHistory(false)}
              onOpenJob={handleOpenJob}
              onCompareJob={handleCompareFromHistory}
              onExportCsv={handleExportCsv}
              exportingId={exportingId}
              onDeleteJob={handleDeleteJob}
              onGoHome={() => setActiveTab('dashboard')}
            />
          )}
        </AnimatePresence>
        </Suspense>

        <footer className="mt-6 border-t border-white/[0.07] py-5 text-center font-mono text-[11px] text-[#A8A095]">
          EchoSight Solaris · FastAPI · Hybrid VADER + TF-IDF · Neon Postgres · React · Recharts
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  const [notice, setNotice] = useState(null);

  const notify = useCallback((payload) => {
    setNotice({ ...payload, id: `${Date.now()}-${Math.random()}` });
  }, []);

  const dismiss = useCallback(() => setNotice(null), []);

  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <AuthProvider onNotify={notify}>
          <EchoSightWorkspace notify={notify} />
          <Toast notice={notice} onDismiss={dismiss} />
        </AuthProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
