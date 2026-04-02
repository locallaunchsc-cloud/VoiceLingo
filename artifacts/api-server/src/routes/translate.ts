import { Router } from "express";
import OpenAI from "openai";
import { TranslatePhraseBody } from "@workspace/api-zod";

const router = Router();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  ja: "Japanese",
  zh: "Mandarin Chinese",
  ko: "Korean",
  ar: "Arabic",
  ru: "Russian",
  hi: "Hindi",
  tr: "Turkish",
  nl: "Dutch",
  pl: "Polish",
  sv: "Swedish",
  da: "Danish",
  fi: "Finnish",
  no: "Norwegian",
  th: "Thai",
  vi: "Vietnamese",
};

router.post("/translate", async (req, res) => {
  const parsed = TranslatePhraseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.message });
    return;
  }

  const { text, sourceLanguage, targetLanguage, scenario } = parsed.data;
  const targetLangName = LANGUAGE_NAMES[targetLanguage] ?? targetLanguage;
  const scenarioNote = scenario ? ` The context is: ${scenario.replace(/_/g, " ")}.` : "";

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a professional language teacher specializing in natural, conversational speech. 
Your job is to translate phrases into natural spoken ${targetLangName} that a native speaker would actually use — not textbook formal language.${scenarioNote}

Always respond with valid JSON only in this exact format:
{
  "translation": "<natural spoken phrase in ${targetLangName}>",
  "romanization": "<romanization/pronunciation guide, ONLY if target language uses non-Latin script, otherwise null>",
  "explanation": "<1-2 sentence note on tone, register, or cultural context — optional, null if not needed>"
}`,
        },
        {
          role: "user",
          content: `Translate this phrase naturally into ${targetLangName}: "${text}"`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const content = response.choices[0].message.content ?? "{}";
    const result = JSON.parse(content) as {
      translation: string;
      romanization?: string | null;
      explanation?: string | null;
    };

    res.json({
      translation: result.translation,
      romanization: result.romanization ?? undefined,
      explanation: result.explanation ?? undefined,
      sourceText: text,
    });
  } catch (err) {
    req.log.error({ err }, "Translation failed");
    res.status(500).json({ error: "Translation failed", details: String(err) });
  }
});

export default router;
