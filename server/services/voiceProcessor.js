import { processVoiceLocally, transliterateToRoman } from './localVoiceEngine.js';

const GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
];
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const ALLOWED_STATUSES = new Set(['Positive', 'Negative', 'Refer to Credit']);

const SYSTEM_PROMPT = `You are VeriVoice, a Wispr-Flow-style voice AI engine for Indian Bank Loan Field Verification (CPV / FI).
Your task:
1. Auto-detect the spoken language(s) (English, Telugu, Hindi, Tenglish, Hinglish, or mixed).
2. Remove all filler words (um, uh, like, basically, you know) and irrelevant chatter.
3. Resolve all real-time self-corrections (e.g., "met wife, sorry met husband Rajesh" -> keep ONLY husband Rajesh; "rented house no wait own house" -> keep ONLY self-owned residence).
4. Translate and rewrite ONLY the facts explicitly spoken in the input into 2-4 concise, objective, formal Indian bank CPV English sentences (covering site visited, person met & relationship, occupancy/ownership & stay duration, neighbor/watchman check, and red flags if mentioned).
5. STRICT GROUNDING RULE: NEVER invent or guess names, relationships, ownership, durations, or confirmations that were not explicitly spoken. If the audio is silent, empty, or contains no intelligible verification details, set cleanFindings to "Audio was silent or unclear; please re-record your field observation." and recommendedStatus to "Refer to Credit".
6. Suggest ONE status from: "Positive", "Negative", or "Refer to Credit" ("Negative" for vacated/locked-vacant/mismatch/refused; "Refer to Credit" for inconclusive/partial/silent; "Positive" when verified satisfactorily).
7. Return STRICT JSON matching this exact schema:
{
  "rawTranscript": "exact phonetic transcription of what was spoken",
  "detectedLanguage": "e.g. Telugu / Tenglish, Hindi / Hinglish, English (en-IN)",
  "cleanFindings": "formal English CPV findings",
  "recommendedStatus": "Positive" | "Negative" | "Refer to Credit"
}`;

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

async function callGemini({ transcript, audioBase64, audioMimeType, verificationType, area, customerName }) {
  const apiKey = process.env.GEMINI_API_KEY.trim();
  const contextLine = `Case context: Verification Type=${verificationType || 'Residence'}, Area=${area || 'Hyderabad'}, Applicant=${customerName || 'Applicant'}.`;

  const parts = [{ text: contextLine }];

  if (audioBase64) {
    parts.push({
      inlineData: {
        mimeType: audioMimeType || 'audio/webm',
        data: audioBase64,
      },
    });
    parts.push({
      text: 'Transcribe this field executive voice recording internally, clean all fillers and self-corrections, translate to formal bank CPV English, and return the JSON result.',
    });
  } else {
    parts.push({
      text: `Raw spoken input:\n"""${transcript}"""`,
    });
  }

  let lastError = 'No Gemini model responded';
  const timeoutMs = audioBase64 ? 30000 : 15000;

  for (const model of GEMINI_MODELS) {
    const t0 = Date.now();
    try {
      const response = await fetch(
        `${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) {
        const errSnippet = (await response.text()).slice(0, 140);
        lastError = `${model} (${response.status} in ${Date.now() - t0}ms): ${errSnippet}`;
        console.warn('[VeriVoice] Gemini model skipped:', lastError);
        continue;
      }

      const data = await response.json();
      const rawTextPayload = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawTextPayload) {
        lastError = `${model} returned empty candidate payload`;
        continue;
      }

      const cleanJsonText = rawTextPayload
        .replace(/^```json\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(cleanJsonText);
      const cleanFindings = String(parsed.cleanFindings || '').trim();
      const recommendedStatus = ALLOWED_STATUSES.has(parsed.recommendedStatus)
        ? parsed.recommendedStatus
        : 'Refer to Credit';

      if (!cleanFindings) {
        lastError = `${model} omitted cleanFindings in JSON`;
        continue;
      }

      console.log(`[VeriVoice] Gemini (${model}) succeeded in ${Date.now() - t0}ms`);
      return {
        cleanFindings,
        recommendedStatus,
        detectedLanguage: String(parsed.detectedLanguage || 'Auto-detected'),
        rawTranscript: transliterateToRoman(
          String(parsed.rawTranscript || transcript || '[Audio Recording]').trim()
        ),
        mode: 'gemini',
      };
    } catch (err) {
      lastError = `${model} failed (${Date.now() - t0}ms): ${err.message}`;
      console.warn('[VeriVoice] Gemini attempt failed:', lastError);
    }
  }

  throw new Error(lastError);
}

/**
 * Processes voice input (transcript text and/or raw audio) using Gemini 2.5 Flash
 * when GEMINI_API_KEY is configured, automatically falling back to Local Mode.
 */
export async function processVoiceInput(payload) {
  const { transcript = '', audioBase64, preferredMode } = payload || {};

  if (preferredMode !== 'local' && isGeminiConfigured() && (audioBase64 || transcript.trim())) {
    try {
      return await callGemini(payload);
    } catch (err) {
      console.warn('[VeriVoice] Gemini call failed, falling back to Local Voice Engine:', err.message);
      if (transcript.trim()) {
        return processVoiceLocally(payload);
      }
      throw new Error('Audio processing failed and no fallback transcript was provided.');
    }
  }

  return processVoiceLocally(payload);
}
