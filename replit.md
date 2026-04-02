# VoiceLingo Workspace

## Overview

pnpm workspace monorepo with a voice-first language learning app built for ElevenHacks.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (not used in VoiceLingo — session-only history)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## VoiceLingo App

A voice-first language practice app. Record a phrase → transcribe → translate → speak back.

### Frontend (`artifacts/voicelingo/`)
- React + Vite + TypeScript + Tailwind CSS
- Landing page (`/`) and main app page (`/app`)
- Browser MediaRecorder for audio recording
- ElevenLabs Voice Design panel (collapsible sheet)
- Scenario chips (restaurant, airport, small talk, etc.)
- Session-based phrase history

### Backend (`artifacts/api-server/`)
API routes:
- `POST /api/transcribe` — OpenAI Whisper speech-to-text
- `POST /api/translate` — GPT-4o natural translation with romanization
- `POST /api/speak` — ElevenLabs TTS audio generation
- `POST /api/voice-design` — ElevenLabs Voice Design (create-previews → create-voice-from-preview)

### Environment Variables Required
- `ELEVENLABS_API_KEY` — ElevenLabs API
- `OPENAI_API_KEY` — OpenAI Whisper + GPT-4o

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/voicelingo run dev` — run frontend locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
