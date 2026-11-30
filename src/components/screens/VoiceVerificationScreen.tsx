import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Loader2,
  MapPin,
  Mic,
  Phone,
  RotateCcw,
  Square,
  XCircle,
} from 'lucide-react';
import type {
  Application,
  MicLanguageHint,
  RecommendedStatus,
  VoiceEngineMode,
} from '../../types/cpv';
import { VOICE_SAMPLE_PRESETS } from '../../data/voiceSamples';
import { processVoice, updateApplicationFindings } from '../../services/apiClient';
import {
  isSpeechRecognitionSupported,
  startVoiceCapture,
  type VoiceCaptureController,
} from '../../services/speechCapture';
import { StatusBadge } from '../common/StatusBadge';

interface VoiceVerificationScreenProps {
  application: Application;
  engineMode: VoiceEngineMode;
  onBack: () => void;
  onSubmitted: (updated: Application) => void;
}

const RECOMMENDED_STATUS_OPTIONS: Array<{
  value: RecommendedStatus;
  Icon: typeof CheckCircle2;
  activeClass: string;
}> = [
  {
    value: 'Positive',
    Icon: CheckCircle2,
    activeClass:
      'border-[var(--status-positive-border)] bg-[var(--status-positive-bg)] text-[var(--status-positive-text)]',
  },
  {
    value: 'Negative',
    Icon: XCircle,
    activeClass:
      'border-[var(--status-negative-border)] bg-[var(--status-negative-bg)] text-[var(--status-negative-text)]',
  },
  {
    value: 'Refer to Credit',
    Icon: AlertTriangle,
    activeClass:
      'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]',
  },
];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VoiceVerificationScreen({
  application,
  engineMode,
  onBack,
  onSubmitted,
}: VoiceVerificationScreenProps) {
  const [languageHint, setLanguageHint] = useState<MicLanguageHint>('auto');
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [capturedWords, setCapturedWords] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showTextFallback, setShowTextFallback] = useState(() => !isSpeechRecognitionSupported());
  const [manualText, setManualText] = useState('');

  const [cleanFindings, setCleanFindings] = useState(application.findings || '');
  const [recommendedStatus, setRecommendedStatus] = useState<RecommendedStatus>(
    application.status === 'Pending' ? 'Positive' : application.status
  );
  const [rawTranscript, setRawTranscript] = useState(application.rawTranscript || '');
  const [detectedLanguage, setDetectedLanguage] = useState('');
  const [processedMode, setProcessedMode] = useState<VoiceEngineMode | null>(null);
  const [hasPreview, setHasPreview] = useState(Boolean(application.findings));

  const [showRawCapture, setShowRawCapture] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const captureRef = useRef<VoiceCaptureController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      captureRef.current?.cancel();
    };
  }, []);

  const runVoiceCleanup = async (payload: {
    transcript?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    setErrorBanner(null);
    setProcessing(true);

    try {
      const result = await processVoice({
        ...payload,
        preferredMode: engineMode,
        verificationType: application.verificationType,
        area: application.area,
        customerName: application.customerName,
      });

      setCleanFindings(result.cleanFindings);
      setRecommendedStatus(result.recommendedStatus);
      setRawTranscript(result.rawTranscript);
      setDetectedLanguage(result.detectedLanguage);
      setProcessedMode(result.mode);
      setHasPreview(true);
      setShowRawCapture(false);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to process voice input right now.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleToggleRecording = async () => {
    setErrorBanner(null);

    if (!recording) {
      setRecordingSeconds(0);
      setCapturedWords(0);
      try {
        const controller = await startVoiceCapture({
          engineMode,
          languageHint,
          onTranscriptProgress: (count) => setCapturedWords(count),
          onError: (msg) => setErrorBanner(msg),
        });
        captureRef.current = controller;
        setRecording(true);
        timerRef.current = window.setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);
      } catch (err) {
        setShowTextFallback(true);
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'Microphone unavailable. You can type or test a Sample Voice preset below.'
        );
      }
      return;
    }

    // Stop and process
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);

    const controller = captureRef.current;
    captureRef.current = null;
    if (!controller) return;

    const captured = await controller.stop();
    const hasUsableAudio = Boolean(captured.audioBase64 && captured.audioBase64.length >= 2500);
    if (!captured.transcript && !hasUsableAudio) {
      setErrorBanner(
        'No speech was detected. Please speak for at least 1–2 seconds, use a Sample Voice button, or switch to Type / Paste Voice Note.'
      );
      return;
    }

    await runVoiceCleanup(hasUsableAudio ? captured : { transcript: captured.transcript });
  };

  const handleSampleClick = async (transcript: string) => {
    if (recording || processing) return;
    await runVoiceCleanup({ transcript });
  };

  const handleManualProcess = async () => {
    const trimmed = manualText.trim();
    if (!trimmed) {
      setErrorBanner('Enter or paste a field observation note before processing.');
      return;
    }
    await runVoiceCleanup({ transcript: trimmed });
  };

  const handleReRecord = () => {
    setHasPreview(false);
    setCleanFindings('');
    setRawTranscript('');
    setDetectedLanguage('');
    setProcessedMode(null);
    setErrorBanner(null);
    setShowRawCapture(false);
  };

  const handleConfirmSubmit = async () => {
    const trimmed = cleanFindings.trim();
    if (!trimmed) {
      setErrorBanner('Findings preview cannot be empty before submitting.');
      return;
    }

    setSubmitting(true);
    setErrorBanner(null);
    try {
      const updated = await updateApplicationFindings(application.id, {
        status: recommendedStatus,
        findings: trimmed,
        rawTranscript,
      });
      onSubmitted(updated);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to save verification findings.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)]"
      >
        <ArrowLeft className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
        <span>Back to Assigned Cases</span>
      </button>

      {/* Top Card: Read-Only Case Details */}
      <section
        aria-label="Loan application details"
        className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {application.id}
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                {application.bankName}
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                {application.verificationType} Verification
              </span>
            </div>
            <h1 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">
              {application.customerName}
            </h1>
          </div>

          <StatusBadge status={application.status} />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2 text-[var(--text-secondary)]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[var(--text-primary)]">{application.address}</p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                {application.area} · Pincode {application.pincode}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 sm:text-right">
            <div className="inline-flex items-center gap-2 text-[var(--text-secondary)] tabular-nums">
              <Phone className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              <span>{application.phone}</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              Date Received: {application.dateReceived}
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Panel: Voice-First Verification */}
      <section
        aria-label="Voice field verification"
        className="mt-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Voice Field Observation
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Speak naturally in English, Telugu, Hindi, or mixed speech — fillers and corrections are cleaned automatically
            </p>
          </div>

          <div className="shrink-0">
            <label htmlFor="mic-language-hint" className="sr-only">
              Speech recognition hint
            </label>
            <select
              id="mic-language-hint"
              value={languageHint}
              onChange={(e) => setLanguageHint(e.target.value as MicLanguageHint)}
              disabled={recording || processing}
              className="min-h-[40px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-1.5 text-base text-[var(--text-secondary)] sm:text-xs"
            >
              <option value="auto">Auto-Detect (Recommended)</option>
              <option value="en-IN">English / Mixed (en-IN)</option>
              <option value="te-IN">తెలుగు Native Mic (te-IN)</option>
              <option value="hi-IN">हिंदी Native Mic (hi-IN)</option>
            </select>
          </div>
        </div>

        {/* Primary Speak Capsule */}
        <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-5">
          <div className="flex flex-col items-center text-center">
            <button
              type="button"
              onClick={handleToggleRecording}
              disabled={processing || submitting}
              className={`inline-flex min-h-[56px] w-full max-w-sm items-center justify-center gap-3 rounded-xl px-6 py-3.5 text-base font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                recording
                  ? 'bg-[var(--status-negative-text)] hover:bg-red-800'
                  : 'bg-[var(--accent-solid)] hover:bg-[var(--accent-hover)]'
              }`}
            >
              {processing ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                  <span>Cleaning &amp; structuring findings…</span>
                </>
              ) : recording ? (
                <>
                  <span className="relative flex h-3 w-3" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                    <span className="relative inline-flex h-3 w-3 rounded-full bg-white" />
                  </span>
                  <Square className="h-4 w-4 fill-current" strokeWidth={1.5} aria-hidden="true" />
                  <span>Stop &amp; Process ({formatDuration(recordingSeconds)})</span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Tap to Speak</span>
                </>
              )}
            </button>

            {recording ? (
              <p className="mt-3 text-xs text-[var(--text-secondary)] tabular-nums">
                Listening privately — capturing speech internally
                {capturedWords > 0 ? ` (${capturedWords} words captured)` : '…'}
              </p>
            ) : (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Raw messy capture stays hidden so your screen stays focused on clean bank findings
              </p>
            )}
          </div>

          {/* 3 Sample Voice Presets + Text Fallback Toggle */}
          <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Try Sample Voice (for mic-free testing)
              </span>
              <button
                type="button"
                onClick={() => setShowTextFallback((prev) => !prev)}
                className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                <Keyboard className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>{showTextFallback ? 'Hide text fallback' : 'Type / Paste Voice Note'}</span>
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {VOICE_SAMPLE_PRESETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={recording || processing || submitting}
                  onClick={() => handleSampleClick(sample.transcript)}
                  className="min-h-[42px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            {showTextFallback ? (
              <div className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <label
                  htmlFor="manual-voice-note"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Voice Note Text Fallback (for browsers without mic speech recognition)
                </label>
                <textarea
                  id="manual-voice-note"
                  rows={3}
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="Type or paste messy Telugu, Hindi, or English speech here…"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={processing || recording}
                    onClick={handleManualProcess}
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] disabled:opacity-50"
                  >
                    Process Note
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {errorBanner ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[var(--status-negative-border)] bg-[var(--status-negative-bg)] px-4 py-3 text-sm text-[var(--status-negative-text)]"
          >
            {errorBanner}
          </div>
        ) : null}

        {/* Clean Findings Preview */}
        {hasPreview ? (
          <div className="mt-6 space-y-5 border-t border-[var(--border-hairline)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="clean-findings-editor"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                Clean Findings Preview
              </label>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                {detectedLanguage ? (
                  <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5">
                    Detected: {detectedLanguage}
                  </span>
                ) : null}
                {processedMode ? (
                  <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5">
                    {processedMode === 'gemini' ? 'Gemini AI' : 'Local Engine'}
                  </span>
                ) : null}
              </div>
            </div>

            <textarea
              id="clean-findings-editor"
              rows={4}
              value={cleanFindings}
              onChange={(e) => setCleanFindings(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-base leading-[1.6] text-[var(--text-primary)] sm:text-sm"
            />

            <div>
              <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Suggested Status (review or adjust before submitting)
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested verification status">
                {RECOMMENDED_STATUS_OPTIONS.map((option) => {
                  const Icon = option.Icon;
                  const active = recommendedStatus === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRecommendedStatus(option.value)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                        active
                          ? option.activeClass
                          : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span>{option.value}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {rawTranscript ? (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowRawCapture((prev) => !prev)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {showRawCapture ? (
                    <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  <span>
                    {showRawCapture
                      ? 'Hide raw capture (internal)'
                      : 'Show raw capture (internal)'}
                  </span>
                </button>
                {showRawCapture ? (
                  <p className="mt-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {rawTranscript}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-hairline)] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleReRecord}
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)] disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
                <span>Re-record</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmSubmit}
                disabled={submitting || !cleanFindings.trim()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-solid)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                    <span>Saving findings…</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Confirm &amp; Submit Findings</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
