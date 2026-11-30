import type { MicLanguageHint, VoiceEngineMode } from '../types/cpv';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

export interface CaptureStopResult {
  transcript: string;
  audioBase64?: string;
  audioMimeType?: string;
}

export interface VoiceCaptureController {
  stop: () => Promise<CaptureStopResult>;
  cancel: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(
    typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function isAudioRecorderSupported(): boolean {
  return Boolean(
    typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function resolveRecognitionLang(hint: MicLanguageHint): string {
  if (hint === 'te-IN') return 'te-IN';
  if (hint === 'hi-IN') return 'hi-IN';
  return 'en-IN';
}

/**
 * Starts dual-capable voice capture:
 * - In Gemini mode (or when MediaRecorder is available), records raw audio for native auto-language detection.
 * - Simultaneously runs browser SpeechRecognition (if supported) to provide zero-key capture and fallback text.
 */
export async function startVoiceCapture(options: {
  engineMode: VoiceEngineMode;
  languageHint: MicLanguageHint;
  onTranscriptProgress?: (wordCount: number) => void;
  onError?: (message: string) => void;
}): Promise<VoiceCaptureController> {
  const { engineMode, languageHint, onTranscriptProgress, onError } = options;

  let finalTranscript = '';
  let interimTranscript = '';
  let recognition: SpeechRecognitionLike | null = null;
  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  const audioChunks: BlobPart[] = [];
  let cancelled = false;

  const SpeechCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

  // Use raw MediaRecorder audio capture in Gemini mode (enables true spoken language auto-detection)
  if (engineMode === 'gemini' && isAudioRecorderSupported()) {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      mediaRecorder = preferredMime
        ? new MediaRecorder(mediaStream, { mimeType: preferredMime })
        : new MediaRecorder(mediaStream);

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunks.push(ev.data);
        }
      };
      mediaRecorder.start(250);
    } catch {
      if (!SpeechCtor) {
        throw new Error(
          'Microphone access was blocked or unavailable. Use the Type / Paste Voice Note fallback or Sample Voice buttons.'
        );
      }
    }
  }

  if (SpeechCtor) {
    recognition = new SpeechCtor();
    recognition.lang = resolveRecognitionLang(languageHint);
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalTranscript = `${finalTranscript} ${piece}`.trim();
        } else {
          interim = `${interim} ${piece}`.trim();
        }
      }
      interimTranscript = interim;
      const combined = `${finalTranscript} ${interimTranscript}`.trim();
      const count = combined ? combined.split(/\s+/).length : 0;
      onTranscriptProgress?.(count);
    };

    recognition.onerror = (ev) => {
      if (cancelled) return;
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        onError?.('Microphone permission denied. Please allow mic access or use text/sample input.');
      }
    };

    try {
      recognition.start();
    } catch {
      // Ignore duplicate start errors
    }
  } else if (!mediaRecorder) {
    throw new Error(
      'This browser does not support live speech recognition. Use Type / Paste Voice Note or try a Sample Voice button.'
    );
  }

  const cleanupMedia = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
  };

  return {
    cancel() {
      cancelled = true;
      try {
        recognition?.abort();
      } catch {
        // noop
      }
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        try {
          mediaRecorder.stop();
        } catch {
          // noop
        }
      }
      cleanupMedia();
    },

    async stop(): Promise<CaptureStopResult> {
      if (recognition) {
        try {
          recognition.stop();
        } catch {
          // noop
        }
        // Small tick so final SpeechRecognition result flushes cleanly
        await new Promise((r) => window.setTimeout(r, 250));
      }

      let audioBase64: string | undefined;
      let audioMimeType: string | undefined;

      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        const recorder = mediaRecorder;
        const blob = await new Promise<Blob>((resolve) => {
          recorder.onstop = () => {
            resolve(new Blob(audioChunks, { type: recorder.mimeType || 'audio/webm' }));
          };
          recorder.stop();
        });
        if (blob.size > 0) {
          audioBase64 = await blobToBase64(blob);
          audioMimeType = (blob.type || 'audio/webm').split(';')[0];
        }
      }

      cleanupMedia();

      const transcript = `${finalTranscript} ${interimTranscript}`.trim();
      return {
        transcript,
        audioBase64,
        audioMimeType,
      };
    },
  };
}
