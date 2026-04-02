import { useLocation } from "wouter";
import { Mic, Languages, Volume2, Sparkles, ChevronRight, Globe, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Mic,
    title: "Speak Naturally",
    description: "Record your voice and get instant transcription with OpenAI Whisper.",
  },
  {
    icon: Languages,
    title: "Real Translation",
    description: "Get conversational phrases a native speaker would actually use — not textbook language.",
  },
  {
    icon: Volume2,
    title: "Hear It Spoken",
    description: "ElevenLabs voices bring your translated phrase to life with natural pronunciation.",
  },
  {
    icon: Sparkles,
    title: "Design Your Tutor",
    description: "Create a custom AI tutor voice with ElevenLabs Voice Design. Your practice partner, your way.",
  },
];

const SCENARIOS = ["Restaurant", "Airport", "Small Talk", "Business", "Hotel", "Shopping"];

const LANG_PAIRS = [
  { from: "English", to: "Japanese", phrase: "Where is the nearest train station?" },
  { from: "English", to: "Spanish", phrase: "A table for two, please." },
  { from: "English", to: "French", phrase: "Excuse me, could you help me?" },
];

export default function Home() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Mic className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg tracking-tight">VoiceLingo</span>
          </div>
          <Button
            data-testid="button-start-nav"
            onClick={() => navigate("/app")}
            size="sm"
          >
            Start practicing
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
            <Zap className="w-3.5 h-3.5" />
            Powered by ElevenLabs + OpenAI
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-none mb-6">
            Speak the language,
            <br />
            <span className="text-primary">not the textbook.</span>
          </h1>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            Record yourself, get a natural translation, hear it spoken back. VoiceLingo turns real conversation into language practice.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              data-testid="button-start-hero"
              size="lg"
              className="text-base px-8 gap-2"
              onClick={() => navigate("/app")}
            >
              Start practicing free
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              data-testid="button-demo"
              size="lg"
              variant="outline"
              className="text-base px-8 gap-2"
              onClick={() => navigate("/app")}
            >
              <Volume2 className="w-4 h-4" />
              Hear a demo
            </Button>
          </div>
        </div>
      </section>

      {/* Live example */}
      <section className="py-16 px-6 bg-muted/40">
        <div className="max-w-3xl mx-auto">
          <p className="text-center text-sm text-muted-foreground mb-8 font-medium uppercase tracking-wider">Example translations</p>
          <div className="grid gap-4">
            {LANG_PAIRS.map((pair, i) => (
              <div
                key={i}
                className="bg-card border border-card-border rounded-xl p-5 flex items-center gap-4"
              >
                <div className="flex-1 text-sm text-muted-foreground">{pair.phrase}</div>
                <div className="flex items-center gap-2 text-xs font-medium text-primary shrink-0">
                  <Globe className="w-3.5 h-3.5" />
                  {pair.from} → {pair.to}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scenarios */}
      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-muted-foreground mb-6 font-medium uppercase tracking-wider">Practice any situation</p>
          <div className="flex flex-wrap justify-center gap-3">
            {SCENARIOS.map((s) => (
              <button
                key={s}
                data-testid={`chip-scenario-${s.toLowerCase()}`}
                onClick={() => navigate("/app")}
                className="px-4 py-2 rounded-full border border-border bg-card text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-muted/40">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-14 tracking-tight">Everything you need to actually speak</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-card border border-card-border rounded-xl p-6">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4 tracking-tight">Ready to start?</h2>
          <p className="text-muted-foreground mb-8">Pick a scenario, record a phrase, and hear your translation in seconds.</p>
          <Button
            data-testid="button-start-cta"
            size="lg"
            className="text-base px-10"
            onClick={() => navigate("/app")}
          >
            Open the practice app
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <Mic className="w-3 h-3 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm">VoiceLingo</span>
          </div>
          <p className="text-xs text-muted-foreground">Built for the ElevenHacks Replit Challenge</p>
        </div>
      </footer>
    </div>
  );
}
