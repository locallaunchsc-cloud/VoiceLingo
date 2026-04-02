import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import {
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Copy,
  Check,
  Sparkles,
  ChevronLeft,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Clock,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import {
  useTranscribeAudio,
  useTranslatePhrase,
  useSpeakText,
  useDesignVoice,
} from "@workspace/api-client-react";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "ja", label: "Japanese" },
  { code: "zh", label: "Chinese" },
  { code: "ko", label: "Korean" },
  { code: "ar", label: "Arabic" },
  { code: "ru", label: "Russian" },
  { code: "hi", label: "Hindi" },
];

const SCENARIOS = [
  { id: "restaurant", label: "Restaurant", phrase: "I'd like to order the house special, please." },
  { id: "airport", label: "Airport", phrase: "Where is the gate for my flight?" },
  { id: "small_talk", label: "Small Talk", phrase: "What a beautiful day today." },
  { id: "business", label: "Business", phrase: "It's a pleasure to meet you." },
  { id: "hotel", label: "Hotel", phrase: "I'd like to check in. I have a reservation." },
  { id: "shopping", label: "Shopping", phrase: "How much does this cost?" },
  { id: "directions", label: "Directions", phrase: "How do I get to the city center?" },
  { id: "emergency", label: "Emergency", phrase: "Please call an ambulance." },
];

interface PhraseHistoryItem {
  id: string;
  original: string;
  translation: string;
  romanization?: string;
  targetLanguage: string;
  audioBase64?: string;
}

function playAudio(base64: string, mimeType = "audio/mpeg") {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.play();
  audio.onended = () => URL.revokeObjectURL(url);
}

export default function AppView() {
  const [, navigate] = useLocation();

  // Language settings
  const [sourceLang, setSourceLang] = useState("en");
  const [targetLang, setTargetLang] = useState("es");
  const [activeScenario, setActiveScenario] = useState<string | null>(null);

  // Content state
  const [transcript, setTranscript] = useState("");
  const [translation, setTranslation] = useState("");
  const [romanization, setRomanization] = useState<string | undefined>();
  const [explanation, setExplanation] = useState<string | undefined>();
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioMime, setAudioMime] = useState("audio/mpeg");

  // UI state
  const [copied, setCopied] = useState(false);
  const [transcribeError, setTranscribeError] = useState(false);
  const [voiceDesignOpen, setVoiceDesignOpen] = useState(false);
  const [voiceDescription, setVoiceDescription] = useState("");
  const [activeVoiceId, setActiveVoiceId] = useState<string | undefined>();
  const [activeVoiceName, setActiveVoiceName] = useState<string | undefined>();
  const [voicePreviewAudio, setVoicePreviewAudio] = useState<{ base64: string; mime: string } | null>(null);

  // Phrase history
  const [history, setHistory] = useState<PhraseHistoryItem[]>(() => {
    try {
      const saved = sessionStorage.getItem("voicelingo_history");
      return saved ? (JSON.parse(saved) as PhraseHistoryItem[]) : [];
    } catch {
      return [];
    }
  });

  const saveHistory = useCallback((items: PhraseHistoryItem[]) => {
    setHistory(items);
    try {
      sessionStorage.setItem("voicelingo_history", JSON.stringify(items));
    } catch {}
  }, []);

  // API hooks
  const transcribeMutation = useTranscribeAudio();
  const translateMutation = useTranslatePhrase();
  const speakMutation = useSpeakText();
  const designVoiceMutation = useDesignVoice();

  // Audio recording
  const { recordingState, error: micError, startRecording, stopRecording, cancelRecording } = useAudioRecorder();

  const isLoading =
    transcribeMutation.isPending ||
    translateMutation.isPending ||
    speakMutation.isPending ||
    recordingState === "processing";

  function clearResult() {
    setTranscript("");
    setTranslation("");
    setRomanization(undefined);
    setExplanation(undefined);
    setAudioBase64(null);
    setTranscribeError(false);
  }

  function handleScenarioClick(scenario: (typeof SCENARIOS)[0]) {
    setActiveScenario(scenario.id);
    clearResult();
    // Pre-fill with the phrase and auto-translate
    setTranscript(scenario.phrase);
    runTranslate(scenario.phrase, scenario.id);
  }

  function runTranslate(text: string, scenario?: string) {
    setTranslation("");
    setRomanization(undefined);
    setExplanation(undefined);
    setAudioBase64(null);

    translateMutation.mutate(
      {
        text,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        scenario,
      },
      {
        onSuccess: (data) => {
          setTranslation(data.translation);
          setRomanization(data.romanization ?? undefined);
          setExplanation(data.explanation ?? undefined);
          runSpeak(data.translation);

          const item: PhraseHistoryItem = {
            id: Date.now().toString(),
            original: text,
            translation: data.translation,
            romanization: data.romanization ?? undefined,
            targetLanguage: targetLang,
          };
          saveHistory([item, ...history].slice(0, 5));
        },
        onError: () => {
          setTranslation("Translation failed. Try again.");
        },
      }
    );
  }

  function runSpeak(text: string) {
    speakMutation.mutate(
      { text, voiceId: activeVoiceId, language: targetLang },
      {
        onSuccess: (data) => {
          setAudioBase64(data.audioBase64);
          setAudioMime(data.mimeType);
          playAudio(data.audioBase64, data.mimeType);
        },
      }
    );
  }

  async function handleRecord() {
    if (recordingState === "recording") {
      try {
        const { audioBase64: b64, mimeType } = await stopRecording();
        setTranscribeError(false);

        transcribeMutation.mutate(
          { audioBase64: b64, mimeType, sourceLanguage: sourceLang },
          {
            onSuccess: (data) => {
              setTranscript(data.transcript);
              runTranslate(data.transcript, activeScenario ?? undefined);
            },
            onError: () => {
              setTranscribeError(true);
            },
          }
        );
      } catch {
        setTranscribeError(true);
      }
    } else {
      clearResult();
      startRecording();
    }
  }

  function handleCopy() {
    if (translation) {
      navigator.clipboard.writeText(translation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleReplay() {
    if (audioBase64) playAudio(audioBase64, audioMime);
  }

  function handleHistoryReplay(item: PhraseHistoryItem) {
    setTranscript(item.original);
    setTranslation(item.translation);
    setRomanization(item.romanization);
    setExplanation(undefined);
    setAudioBase64(null);
    runSpeak(item.translation);
  }

  function handleDesignVoice() {
    if (!voiceDescription.trim()) return;
    designVoiceMutation.mutate(
      { description: voiceDescription },
      {
        onSuccess: (data) => {
          setVoicePreviewAudio({
            base64: data.previewAudioBase64 ?? "",
            mime: data.previewMimeType ?? "audio/mpeg",
          });
          if (data.previewAudioBase64) {
            playAudio(data.previewAudioBase64, data.previewMimeType ?? "audio/mpeg");
          }
          // Auto-activate the voice
          setActiveVoiceId(data.voiceId);
          setActiveVoiceName(data.name);
        },
      }
    );
  }

  const recordBtnClass =
    recordingState === "recording"
      ? "w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg ring-4 ring-red-500/30 animate-pulse"
      : "w-20 h-20 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <button
            data-testid="button-back"
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            VoiceLingo
          </button>

          <div className="flex items-center gap-2">
            {activeVoiceName && (
              <span className="hidden sm:flex items-center gap-1.5 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full">
                <Sparkles className="w-3 h-3" />
                {activeVoiceName.slice(0, 20)}
              </span>
            )}
            <Sheet open={voiceDesignOpen} onOpenChange={setVoiceDesignOpen}>
              <SheetTrigger asChild>
                <Button data-testid="button-voice-design" variant="outline" size="sm" className="gap-1.5">
                  <Wand2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Voice Design</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-full sm:w-96">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Design Your Tutor Voice
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Describe your ideal language tutor voice and ElevenLabs will create it.
                  </p>
                  <Textarea
                    data-testid="input-voice-description"
                    placeholder="A warm, encouraging female tutor with a slight French accent and clear pronunciation..."
                    value={voiceDescription}
                    onChange={(e) => setVoiceDescription(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                  <Button
                    data-testid="button-generate-voice"
                    onClick={handleDesignVoice}
                    disabled={!voiceDescription.trim() || designVoiceMutation.isPending}
                    className="w-full gap-2"
                  >
                    {designVoiceMutation.isPending ? (
                      <>Designing voice...</>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        Generate voice
                      </>
                    )}
                  </Button>

                  {designVoiceMutation.isError && (
                    <p className="text-sm text-destructive">Voice design failed. Please try again.</p>
                  )}

                  {voicePreviewAudio && (
                    <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                      <p className="text-sm font-medium">Preview ready</p>
                      <div className="flex gap-2">
                        <Button
                          data-testid="button-play-preview"
                          variant="outline"
                          size="sm"
                          className="flex-1 gap-1.5"
                          onClick={() => playAudio(voicePreviewAudio.base64, voicePreviewAudio.mime)}
                        >
                          <Play className="w-3.5 h-3.5" />
                          Play preview
                        </Button>
                        <Button
                          data-testid="button-use-voice"
                          size="sm"
                          className="flex-1 gap-1.5"
                          onClick={() => {
                            setVoiceDesignOpen(false);
                          }}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Use this voice
                        </Button>
                      </div>
                      {activeVoiceName && (
                        <p className="text-xs text-muted-foreground">Active: {activeVoiceName}</p>
                      )}
                    </div>
                  )}

                  {activeVoiceId && !voicePreviewAudio && (
                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                      <div>
                        <p className="text-sm font-medium">{activeVoiceName ?? "Custom voice"}</p>
                        <p className="text-xs text-muted-foreground">Active tutor voice</p>
                      </div>
                      <Button
                        data-testid="button-remove-voice"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setActiveVoiceId(undefined);
                          setActiveVoiceName(undefined);
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 space-y-6">
        {/* Language selectors */}
        <div className="flex items-center gap-3">
          <Select
            value={sourceLang}
            onValueChange={(v) => { setSourceLang(v); clearResult(); }}
          >
            <SelectTrigger data-testid="select-source-language" className="flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="text-muted-foreground text-sm font-medium px-1">→</div>

          <Select
            value={targetLang}
            onValueChange={(v) => { setTargetLang(v); clearResult(); }}
          >
            <SelectTrigger data-testid="select-target-language" className="flex-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.filter((l) => l.code !== sourceLang).map((l) => (
                <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Scenario chips */}
        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              data-testid={`chip-${s.id}`}
              onClick={() => handleScenarioClick(s)}
              disabled={isLoading}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                activeScenario === s.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Recording section */}
        <div className="bg-card border border-card-border rounded-2xl p-6">
          <div className="flex flex-col items-center gap-4">
            {/* Mic button */}
            <button
              data-testid="button-record"
              onClick={handleRecord}
              disabled={isLoading && recordingState !== "recording"}
              className={recordBtnClass}
              aria-label={recordingState === "recording" ? "Stop recording" : "Start recording"}
            >
              {recordingState === "recording" ? (
                <Square className="w-7 h-7 mx-auto" />
              ) : (
                <Mic className="w-7 h-7 mx-auto" />
              )}
            </button>

            <p className="text-sm text-muted-foreground text-center">
              {recordingState === "recording"
                ? "Recording... tap to stop"
                : recordingState === "processing"
                ? "Processing audio..."
                : "Tap to record your phrase"}
            </p>

            {micError && (
              <p className="text-sm text-destructive text-center">{micError}</p>
            )}

            {/* Transcript */}
            {transcript && (
              <div
                data-testid="text-transcript"
                className="w-full rounded-xl bg-muted/60 px-4 py-3 text-sm text-foreground"
              >
                <span className="text-xs text-muted-foreground block mb-1">You said</span>
                {transcript}
              </div>
            )}

            {transcribeError && (
              <div className="flex items-center gap-3 w-full rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3">
                <MicOff className="w-4 h-4 text-destructive shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-destructive">Couldn't hear that clearly — try again.</p>
                </div>
                <Button
                  data-testid="button-retry"
                  variant="outline"
                  size="sm"
                  onClick={() => { setTranscribeError(false); startRecording(); }}
                >
                  <RotateCcw className="w-3 h-3 mr-1" />
                  Retry
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Loading state */}
        {(translateMutation.isPending || speakMutation.isPending) && !translation && (
          <div className="bg-card border border-card-border rounded-2xl p-6 animate-pulse">
            <div className="h-4 bg-muted rounded-full w-1/3 mb-3" />
            <div className="h-8 bg-muted rounded-full w-2/3 mb-2" />
            <div className="h-4 bg-muted rounded-full w-1/2" />
          </div>
        )}

        {/* Translation result */}
        {translation && (
          <div
            data-testid="card-translation"
            className="bg-card border border-card-border rounded-2xl p-6 space-y-4"
          >
            <div>
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider block mb-2">
                {LANGUAGES.find((l) => l.code === targetLang)?.label ?? targetLang}
              </span>
              <p
                data-testid="text-translation"
                className="text-2xl font-semibold leading-snug"
              >
                {translation}
              </p>
            </div>

            {romanization && (
              <p
                data-testid="text-romanization"
                className="text-base text-muted-foreground italic"
              >
                {romanization}
              </p>
            )}

            {explanation && (
              <p className="text-sm text-muted-foreground bg-muted/60 rounded-lg px-3 py-2">
                {explanation}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1">
              {audioBase64 ? (
                <Button
                  data-testid="button-replay"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={handleReplay}
                >
                  <Play className="w-3.5 h-3.5" />
                  Replay
                </Button>
              ) : speakMutation.isPending ? (
                <Button variant="outline" size="sm" disabled className="gap-1.5">
                  <VolumeX className="w-3.5 h-3.5" />
                  Generating audio...
                </Button>
              ) : (
                <Button
                  data-testid="button-speak"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => runSpeak(translation)}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Speak
                </Button>
              )}

              <Button
                data-testid="button-copy"
                variant="ghost"
                size="sm"
                className="gap-1.5"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!transcript && !translation && !isLoading && (
          <div className="text-center py-10">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Mic className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">
              Pick a scenario above or tap the microphone to begin.
            </p>
          </div>
        )}

        {/* Phrase history */}
        {history.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Recent phrases
              </span>
            </div>
            <div className="space-y-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  data-testid={`history-item-${item.id}`}
                  onClick={() => handleHistoryReplay(item)}
                  className="w-full text-left bg-card border border-card-border rounded-xl px-4 py-3 hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{item.original}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.translation}</p>
                    </div>
                    <Play className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
