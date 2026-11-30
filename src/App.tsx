import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Application,
  Executive,
  RoleSession,
  VoiceEngineMode,
} from './types/cpv';
import {
  autoAssignApplications,
  fetchApplications,
  fetchExecutives,
  fetchHealth,
} from './services/apiClient';
import { TopNavbar } from './components/layout/TopNavbar';
import { LoginScreen } from './components/screens/LoginScreen';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { VoiceVerificationScreen } from './components/screens/VoiceVerificationScreen';
import { ToastBanner, type ToastMessage } from './components/common/ToastBanner';

export function App() {
  const [session, setSession] = useState<RoleSession | null>(null);
  const [activeCase, setActiveCase] = useState<Application | null>(null);

  const [executives, setExecutives] = useState<Executive[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [engineMode, setEngineMode] = useState<VoiceEngineMode>('local');
  const [hasInitializedMode, setHasInitializedMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [health, execList, appResult] = await Promise.all([
        fetchHealth(),
        fetchExecutives(),
        fetchApplications(),
      ]);
      setGeminiConfigured(health.geminiConfigured);
      if (!hasInitializedMode) {
        setEngineMode(health.engineMode);
        setHasInitializedMode(true);
      }
      setExecutives(execList);
      setApplications(appResult.applications);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load workspace data', 'info');
    } finally {
      setLoading(false);
    }
  }, [hasInitializedMode, showToast]);

  useEffect(() => {
    void loadWorkspaceData();
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [loadWorkspaceData]);

  const handleSelectRole = (nextSession: RoleSession) => {
    setActiveCase(null);
    setSession(nextSession);
    void loadWorkspaceData();
  };

  const handleSwitchRole = () => {
    setActiveCase(null);
    setSession(null);
  };

  const handleAutoAssign = async () => {
    setAssigning(true);
    try {
      const result = await autoAssignApplications();
      setApplications(result.applications);
      showToast(
        result.assignedCount > 0
          ? `Assigned ${result.assignedCount} cases by locality`
          : 'No unassigned cases matched remaining areas',
        result.assignedCount > 0 ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Auto-assign failed', 'info');
    } finally {
      setAssigning(false);
    }
  };

  const handleCaseSubmitted = (updated: Application) => {
    setApplications((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setActiveCase(null);
    showToast(`Saved ${updated.status} findings for ${updated.id}`, 'success');
  };

  const handleChangeEngineMode = (nextMode: VoiceEngineMode) => {
    if (nextMode === 'gemini' && !geminiConfigured) {
      showToast(
        'Gemini AI unavailable — GEMINI_API_KEY is not set in .env (using Local Engine)',
        'info'
      );
      return;
    }
    setEngineMode(nextMode);
    showToast(
      nextMode === 'gemini'
        ? 'Switched to Gemini AI mode'
        : 'Switched to Local Voice Engine mode',
      'info'
    );
  };

  if (!session) {
    return (
      <>
        <LoginScreen
          executives={executives}
          engineMode={engineMode}
          loading={loading}
          onSelectRole={handleSelectRole}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-page)]">
      <TopNavbar
        session={session}
        engineMode={engineMode}
        geminiConfigured={geminiConfigured}
        onChangeEngineMode={handleChangeEngineMode}
        onSwitchRole={handleSwitchRole}
      />

      {activeCase && session.role === 'executive' ? (
        <VoiceVerificationScreen
          application={activeCase}
          engineMode={engineMode}
          onBack={() => setActiveCase(null)}
          onSubmitted={handleCaseSubmitted}
        />
      ) : (
        <DashboardScreen
          session={session}
          applications={applications}
          executives={executives}
          loading={loading}
          assigning={assigning}
          onAutoAssign={handleAutoAssign}
          onOpenVoiceVerification={(app) => setActiveCase(app)}
          onApplicationUpdated={(updated) => {
            setApplications((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            showToast(`Updated ${updated.id}`, 'success');
          }}
        />
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
