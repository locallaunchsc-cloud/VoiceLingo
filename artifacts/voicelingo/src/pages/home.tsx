import { useLocation } from "wouter";
import { useEffect, useRef } from "react";
import { Mic, Languages, Volume2, Sparkles, ChevronRight, Globe, Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_115001_bcdaa3b4-03de-47e7-ad63-ae3e392c32d4.mp4";

// Multicultural floating phrases — same concept ("hello / good to meet you") across many scripts
const FLOATING_PHRASES = [
  { text: "Bonjour", lang: "French",    top: "12%", left: "8%",  delay: "0s",   dur: "9s"  },
  { text: "こんにちは", lang: "Japanese", top: "22%", left: "78%", delay: "2.5s", dur: "11s" },
  { text: "Hola",    lang: "Spanish",  top: "55%", left: "6%",  delay: "1s",   dur: "10s" },
  { text: "مرحبا",   lang: "Arabic",   top: "68%", left: "82%", delay: "3.5s", dur: "8s"  },
  { text: "Ciao",    lang: "Italian",  top: "78%", left: "14%", delay: "0.5s", dur: "12s" },
  { text: "안녕하세요", lang: "Korean",   top: "35%", left: "85%", delay: "4s",   dur: "9.5s"},
  { text: "Hallo",   lang: "German",   top: "18%", left: "55%", delay: "6s",   dur: "10s" },
  { text: "Olá",     lang: "Portuguese",top:"80%", left: "60%", delay: "2s",   dur: "8.5s"},
  { text: "你好",    lang: "Chinese",  top: "45%", left: "2%",  delay: "5s",   dur: "11s" },
  { text: "Привет",  lang: "Russian",  top: "8%",  left: "32%", delay: "7s",   dur: "9s"  },
  { text: "नमस्ते",  lang: "Hindi",    top: "62%", left: "45%", delay: "3s",   dur: "12s" },
  { text: "Merhaba", lang: "Turkish",  top: "30%", left: "22%", delay: "8s",   dur: "10s" },
];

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

function VideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const rafRef = useRef<number | null>(null);
  const fadingOutRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    function cancelRaf() {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    }

    function fadeIn(duration = 500) {
      cancelRaf();
      const start = performance.now();
      const from = video!.style.opacity ? parseFloat(video!.style.opacity) : 0;
      function step(now: number) {
        const progress = Math.min((now - start) / duration, 1);
        video!.style.opacity = String(from + (1 - from) * progress);
        if (progress < 1) rafRef.current = requestAnimationFrame(step);
      }
      rafRef.current = requestAnimationFrame(step);
    }

    function fadeOut(duration = 500, onDone?: () => void) {
      cancelRaf();
      const start = performance.now();
      const from = video!.style.opacity ? parseFloat(video!.style.opacity) : 1;
      function step(now: number) {
        const progress = Math.min((now - start) / duration, 1);
        video!.style.opacity = String(from * (1 - progress));
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          onDone?.();
        }
      }
      rafRef.current = requestAnimationFrame(step);
    }

    function handleTimeUpdate() {
      if (!video) return;
      const remaining = video.duration - video.currentTime;
      if (remaining <= 0.55 && !fadingOutRef.current) {
        fadingOutRef.current = true;
        fadeOut(500);
      }
    }

    function handleEnded() {
      if (!video) return;
      video.style.opacity = "0";
      fadingOutRef.current = false;
      setTimeout(() => {
        video.currentTime = 0;
        video.play().then(() => fadeIn(500)).catch(() => {});
      }, 100);
    }

    function handleCanPlay() {
      video.play().then(() => fadeIn(500)).catch(() => {});
    }

    video.style.opacity = "0";
    video.addEventListener("canplaythrough", handleCanPlay, { once: true });
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("ended", handleEnded);

    return () => {
      cancelRaf();
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("ended", handleEnded);
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={VIDEO_URL}
      muted
      playsInline
      preload="auto"
      style={{
        opacity: 0,
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: "translateY(17%)",
      }}
    />
  );
}

export default function Home() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-black text-foreground overflow-x-hidden">

      {/* ── HERO — full screen with video background ── */}
      <section className="relative min-h-screen bg-black overflow-hidden flex flex-col">

        {/* Background video */}
        <VideoBackground />

        {/* Dark overlay gradient */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.25) 40%, rgba(0,0,0,0.6) 100%)",
            zIndex: 1,
          }}
        />

        {/* Floating multilingual phrases */}
        <div style={{ position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none" }}>
          {FLOATING_PHRASES.map((p) => (
            <span
              key={p.lang}
              className="lang-float absolute"
              style={{
                top: p.top,
                left: p.left,
                animationDuration: p.dur,
                animationDelay: p.delay,
                opacity: 0,
              }}
            >
              <span className="liquid-glass rounded-full px-3 py-1.5 text-white/70 text-sm font-medium whitespace-nowrap">
                {p.text}
              </span>
            </span>
          ))}
        </div>

        {/* Nav */}
        <nav className="relative z-20 px-6 pt-6">
          <div className="liquid-glass rounded-full px-6 py-3 flex items-center justify-between max-w-5xl mx-auto">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
                  <Mic className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="font-semibold text-white text-lg">VoiceLingo</span>
              </div>
              <div className="hidden md:flex items-center gap-6">
                {["Features", "Scenarios", "Voice Design"].map((l) => (
                  <span key={l} className="text-white/70 hover:text-white transition-colors text-sm font-medium cursor-pointer">
                    {l}
                  </span>
                ))}
              </div>
            </div>
            <button
              data-testid="button-start-nav"
              onClick={() => navigate("/app")}
              className="liquid-glass rounded-full px-5 py-2 text-white text-sm font-medium hover:bg-white/5 transition-colors"
            >
              Start practicing
            </button>
          </div>
        </nav>

        {/* Hero content */}
        <div
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-12 text-center"
          style={{ transform: "translateY(-8%)" }}
        >
          <div className="inline-flex items-center gap-2 liquid-glass rounded-full px-4 py-1.5 text-white/70 text-xs font-medium mb-8">
            <Zap className="w-3 h-3" />
            Powered by ElevenLabs + OpenAI
          </div>

          <h1
            className="text-5xl md:text-7xl lg:text-8xl text-white mb-6 tracking-tight leading-tight"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            Speak every language
            <br />
            <em>like you live there.</em>
          </h1>

          <p className="text-white/60 text-lg max-w-lg mx-auto mb-10 leading-relaxed">
            Record a phrase, get a natural translation, and hear it spoken back — in 12 languages, instantly.
          </p>

          {/* CTA row */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              data-testid="button-start-hero"
              onClick={() => navigate("/app")}
              className="liquid-glass rounded-full px-8 py-3.5 text-white font-medium text-base flex items-center gap-2 hover:bg-white/5 transition-colors"
            >
              Start practicing free
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              data-testid="button-demo"
              onClick={() => navigate("/app")}
              className="liquid-glass rounded-full px-8 py-3.5 text-white/70 font-medium text-base flex items-center gap-2 hover:text-white hover:bg-white/5 transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              Hear a demo
            </button>
          </div>
        </div>

        {/* Social / scroll hint at bottom */}
        <div className="relative z-10 flex justify-center gap-4 pb-10">
          {["EN", "ES", "FR", "DE", "JA", "ZH"].map((code) => (
            <span
              key={code}
              className="liquid-glass rounded-full w-10 h-10 flex items-center justify-center text-white/60 hover:text-white text-xs font-bold transition-colors"
            >
              {code}
            </span>
          ))}
        </div>
      </section>

      {/* ── FEATURES — below the fold, back to light theme ── */}
      <section className="py-20 px-6 bg-muted/40">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-14 tracking-tight">
            Everything you need to actually speak
          </h2>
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

      {/* ── SCENARIOS ── */}
      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-muted-foreground mb-6 font-medium uppercase tracking-wider">
            Practice any situation
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {SCENARIOS.map((s) => (
              <button
                key={s}
                data-testid={`chip-scenario-${s.toLowerCase().replace(" ", "-")}`}
                onClick={() => navigate("/app")}
                className="px-4 py-2 rounded-full border border-border bg-card text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA — dark with glass ── */}
      <section className="relative py-28 px-6 bg-black overflow-hidden">
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at 50% 120%, rgba(220,80,30,0.2) 0%, transparent 60%)",
          }}
        />
        <div className="relative z-10 max-w-2xl mx-auto text-center">
          <h2
            className="text-4xl md:text-5xl text-white mb-4 tracking-tight"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            The world speaks 7,000 languages.
            <br />
            <em>Start with one.</em>
          </h2>
          <p className="text-white/50 mb-10 text-lg">
            Pick a scenario, record a phrase, and hear your translation in seconds.
          </p>
          <button
            data-testid="button-start-cta"
            onClick={() => navigate("/app")}
            className="liquid-glass rounded-full px-10 py-4 text-white text-base font-medium hover:bg-white/5 transition-colors flex items-center gap-2 mx-auto"
          >
            Open the practice app
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black border-t border-white/10 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center">
              <Mic className="w-3 h-3 text-white" />
            </div>
            <span className="font-semibold text-sm text-white">VoiceLingo</span>
          </div>
          <p className="text-xs text-white/30">Built for the ElevenHacks Replit Challenge</p>
        </div>
      </footer>
    </div>
  );
}
