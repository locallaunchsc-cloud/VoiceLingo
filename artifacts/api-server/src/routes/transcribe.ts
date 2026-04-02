import { Router } from "express";
import OpenAI from "openai";
import { TranscribeAudioBody } from "@workspace/api-zod";

const router = Router();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.post("/transcribe", async (req, res) => {
  const parsed = TranscribeAudioBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.message });
    return;
  }

  const { audioBase64, mimeType = "audio/webm", sourceLanguage = "en" } = parsed.data;

  try {
    const audioBuffer = Buffer.from(audioBase64, "base64");
    const ext = mimeType.includes("mp4") ? "mp4" : mimeType.includes("ogg") ? "ogg" : "webm";
    const filename = `audio.${ext}`;

    const file = new File([audioBuffer], filename, { type: mimeType });

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "whisper-1",
      language: sourceLanguage !== "auto" ? sourceLanguage : undefined,
      response_format: "verbose_json",
    });

    res.json({
      transcript: transcription.text,
      language: (transcription as { language?: string }).language ?? sourceLanguage,
    });
  } catch (err) {
    req.log.error({ err }, "Transcription failed");
    res.status(500).json({ error: "Transcription failed", details: String(err) });
  }
});

export default router;
