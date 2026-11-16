import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult:
    | ((e: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

/** Browser speech-to-text. Calls onText with (base + live transcript). Hidden when unsupported. */
export function MicButton({
  value,
  onText,
  onError,
  disabled,
}: {
  value: string;
  onText: (text: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w["SpeechRecognition"] || w["webkitSpeechRecognition"]));
    return () => rec.current?.stop();
  }, []);

  if (!supported) return null;

  const toggle = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as Record<string, new () => Recognition>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = navigator.language || "en-US";
    r.interimResults = true;
    r.continuous = false;
    const base = value.trim() ? `${value.trim()} ` : "";
    let finalText = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]!;
        if (res.isFinal) finalText += res[0].transcript;
        else interim += res[0].transcript;
      }
      onText(base + finalText + interim);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        onError("Microphone access is blocked. Allow it in your browser settings.");
      else if (e.error === "no-speech") onError("Didn't hear anything. Try again.");
      else if (e.error !== "aborted") onError("Voice input stopped. Try again.");
    };
    r.onend = () => setListening(false);
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      onError("Voice input could not start.");
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      aria-label={listening ? "Stop voice input" : "Speak your scene"}
      title={listening ? "Stop" : "Speak your scene"}
      className={`absolute right-3 bottom-3 flex size-10 items-center justify-center border transition-colors disabled:opacity-50 ${
        listening
          ? "animate-pulse border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground"
      }`}
    >
      {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
    </button>
  );
}
