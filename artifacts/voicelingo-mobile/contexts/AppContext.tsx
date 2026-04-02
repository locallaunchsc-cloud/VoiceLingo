import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface Language {
  code: string;
  name: string;
  flag: string;
}

export const LANGUAGES: Language[] = [
  { code: "es", name: "Spanish", flag: "🇪🇸" },
  { code: "fr", name: "French", flag: "🇫🇷" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "zh", name: "Chinese", flag: "🇨🇳" },
  { code: "de", name: "German", flag: "🇩🇪" },
  { code: "it", name: "Italian", flag: "🇮🇹" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
  { code: "pt", name: "Portuguese", flag: "🇧🇷" },
  { code: "ru", name: "Russian", flag: "🇷🇺" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
  { code: "hi", name: "Hindi", flag: "🇮🇳" },
  { code: "tr", name: "Turkish", flag: "🇹🇷" },
];

export const SCENARIOS = [
  "Restaurant",
  "Airport",
  "Small Talk",
  "Business",
  "Hotel",
  "Shopping",
];

export interface PhraseRecord {
  id: string;
  sourceText: string;
  translation: string;
  romanization?: string;
  explanation?: string;
  targetLanguage: string;
  targetLanguageName: string;
  timestamp: number;
  voiceId?: string;
}

interface AppContextValue {
  targetLanguage: Language;
  setTargetLanguage: (lang: Language) => void;
  scenario: string | null;
  setScenario: (s: string | null) => void;
  selectedVoiceId: string | null;
  selectedVoiceDescription: string;
  setSelectedVoice: (id: string, description: string) => void;
  history: PhraseRecord[];
  addToHistory: (record: Omit<PhraseRecord, "id" | "timestamp">) => void;
  clearHistory: () => void;
}

const HISTORY_KEY = "@voicelingo/history";
const VOICE_KEY = "@voicelingo/voice";

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [targetLanguage, setTargetLanguage] = useState<Language>(LANGUAGES[0]);
  const [scenario, setScenario] = useState<string | null>(null);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string | null>(null);
  const [selectedVoiceDescription, setSelectedVoiceDescription] = useState<string>("Default");
  const [history, setHistory] = useState<PhraseRecord[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(HISTORY_KEY).then((raw) => {
      if (raw) {
        try {
          setHistory(JSON.parse(raw));
        } catch {
          // ignore corrupt data
        }
      }
    });
    AsyncStorage.getItem(VOICE_KEY).then((raw) => {
      if (raw) {
        try {
          const { id, description } = JSON.parse(raw);
          setSelectedVoiceId(id);
          setSelectedVoiceDescription(description);
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const addToHistory = useCallback(
    (record: Omit<PhraseRecord, "id" | "timestamp">) => {
      const entry: PhraseRecord = {
        ...record,
        id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 100);
        AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    AsyncStorage.removeItem(HISTORY_KEY);
  }, []);

  const setSelectedVoice = useCallback((id: string, description: string) => {
    setSelectedVoiceId(id);
    setSelectedVoiceDescription(description);
    AsyncStorage.setItem(VOICE_KEY, JSON.stringify({ id, description }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        targetLanguage,
        setTargetLanguage,
        scenario,
        setScenario,
        selectedVoiceId,
        selectedVoiceDescription,
        setSelectedVoice,
        history,
        addToHistory,
        clearHistory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
