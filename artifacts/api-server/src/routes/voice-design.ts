import { Router } from "express";
import { DesignVoiceBody } from "@workspace/api-zod";

const router = Router();

router.post("/voice-design", async (req, res) => {
  const parsed = DesignVoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.message });
    return;
  }

  const {
    description,
    previewText = "Hello! I'm your language tutor. Let's practice together.",
  } = parsed.data;

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "ElevenLabs API key not configured" });
    return;
  }

  try {
    // Step 1: Use ElevenLabs Voice Design (text-to-voice) to create a voice from description
    const designResponse = await fetch(
      "https://api.elevenlabs.io/v1/text-to-voice/create-previews",
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          voice_description: description,
          text: previewText,
        }),
      }
    );

    if (!designResponse.ok) {
      const errText = await designResponse.text();
      req.log.error({ status: designResponse.status, errText }, "Voice Design preview failed");
      res.status(500).json({ error: "Voice Design failed", details: errText });
      return;
    }

    const designData = await designResponse.json() as {
      previews?: Array<{
        generated_voice_id: string;
        audio_base_64: string;
        media_type: string;
        duration_secs?: number;
      }>;
    };

    const preview = designData.previews?.[0];
    if (!preview) {
      res.status(500).json({ error: "No voice preview returned from ElevenLabs" });
      return;
    }

    const generatedVoiceId = preview.generated_voice_id;

    // Step 2: Save the voice to the library so it has a stable voiceId
    const voiceName = `Tutor - ${description.slice(0, 40)}`;
    const saveResponse = await fetch(
      "https://api.elevenlabs.io/v1/text-to-voice/create-voice-from-preview",
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          voice_name: voiceName,
          voice_description: description,
          generated_voice_id: generatedVoiceId,
          labels: {
            use_case: "language_tutor",
          },
        }),
      }
    );

    if (!saveResponse.ok) {
      // Return the preview voice ID if save failed — still usable for single session
      const errText = await saveResponse.text();
      req.log.warn({ status: saveResponse.status, errText }, "Voice save failed, using preview ID");
      res.json({
        voiceId: generatedVoiceId,
        name: voiceName,
        previewAudioBase64: preview.audio_base_64,
        previewMimeType: preview.media_type,
      });
      return;
    }

    const savedVoice = await saveResponse.json() as {
      voice_id: string;
      name: string;
    };

    res.json({
      voiceId: savedVoice.voice_id,
      name: savedVoice.name ?? voiceName,
      previewAudioBase64: preview.audio_base_64,
      previewMimeType: preview.media_type,
    });
  } catch (err) {
    req.log.error({ err }, "Voice Design request failed");
    res.status(500).json({ error: "Voice Design request failed", details: String(err) });
  }
});

export default router;
