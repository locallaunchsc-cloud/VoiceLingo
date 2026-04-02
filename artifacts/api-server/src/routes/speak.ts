import { Router } from "express";
import { SpeakTextBody } from "@workspace/api-zod";

const router = Router();

const DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // Rachel - clear, warm voice

router.post("/speak", async (req, res) => {
  const parsed = SpeakTextBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.message });
    return;
  }

  const { text, voiceId = DEFAULT_VOICE_ID } = parsed.data;
  const apiKey = process.env.ELEVENLABS_API_KEY;

  if (!apiKey) {
    res.status(500).json({ error: "ElevenLabs API key not configured" });
    return;
  }

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.0,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      req.log.error({ status: response.status, errText }, "ElevenLabs TTS failed");
      res.status(500).json({ error: "TTS generation failed", details: errText });
      return;
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");

    res.json({
      audioBase64: base64,
      mimeType: "audio/mpeg",
    });
  } catch (err) {
    req.log.error({ err }, "TTS request failed");
    res.status(500).json({ error: "TTS request failed", details: String(err) });
  }
});

export default router;
