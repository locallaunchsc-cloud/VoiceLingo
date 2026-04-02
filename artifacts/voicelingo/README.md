# VoiceLingo

A voice-first language practice app built for the ElevenHacks Replit Challenge.

Record a phrase in your language, get a natural translation, and hear it spoken back using ElevenLabs text-to-speech. Design your own custom AI tutor voice using ElevenLabs Voice Design.

## Features

- **Voice recording** — Record audio in the browser using MediaRecorder
- **AI transcription** — OpenAI Whisper converts your speech to text
- **Natural translation** — GPT-4o translates into conversational, native-sounding phrases
- **Pronunciation hints** — Romanization for Japanese, Chinese, Korean, Arabic, Russian
- **ElevenLabs TTS** — High-quality audio playback via ElevenLabs
- **Voice Design** — Create a custom AI tutor voice from a text description
- **Scenario chips** — Quick-start practice for restaurant, airport, small talk, and more
- **Phrase history** — Session-based history of your practice phrases

## Stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Backend**: Express + TypeScript
- **AI**: OpenAI Whisper (transcription) + GPT-4o (translation)
- **Voice**: ElevenLabs TTS + Voice Design API

## Getting Started

1. Clone the repo
2. Copy `.env.example` to `.env` and fill in your API keys
3. Install dependencies: `pnpm install`
4. Start the API server: `pnpm --filter @workspace/api-server run dev`
5. Start the frontend: `pnpm --filter @workspace/voicelingo run dev`

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/transcribe` | POST | Transcribe audio (base64) using OpenAI Whisper |
| `/api/translate` | POST | Translate phrase to target language using GPT-4o |
| `/api/speak` | POST | Generate speech via ElevenLabs TTS |
| `/api/voice-design` | POST | Design a custom voice via ElevenLabs Voice Design |

## Environment Variables

```
ELEVENLABS_API_KEY=  # Required for TTS and Voice Design
OPENAI_API_KEY=      # Required for transcription and translation
```

## Deploy on Replit

This app is ready to deploy directly from Replit. Click the Deploy button in the Replit workspace.
