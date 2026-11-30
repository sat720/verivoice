import { Router } from 'express';
import { processVoiceInput } from '../services/voiceProcessor.js';

export function createVoiceRouter() {
  const router = Router();

  router.post('/voice/process', async (req, res) => {
    const {
      transcript,
      audioBase64,
      audioMimeType,
      preferredMode,
      verificationType,
      area,
      customerName,
    } = req.body || {};

    if ((!transcript || !String(transcript).trim()) && !audioBase64) {
      return res.status(400).json({
        error: 'Provide either spoken transcript text or recorded audio data.',
      });
    }

    try {
      const result = await processVoiceInput({
        transcript: transcript ? String(transcript) : '',
        audioBase64,
        audioMimeType,
        preferredMode,
        verificationType,
        area,
        customerName,
      });
      return res.json(result);
    } catch (err) {
      return res.status(502).json({
        error: err.message || 'Failed to process voice input.',
      });
    }
  });

  return router;
}
