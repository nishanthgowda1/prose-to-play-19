import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };

/** "Install app" button: native prompt where supported, Add to Home Screen tip on iPhone/iPad. */
export function InstallApp({ className = "" }: { className?: string }) {
  const [deferred, setDeferred] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const standalone =
      matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    const ua = navigator.userAgent;
    setIos(/iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as PromptEvent);
    };
    const onInstalled = () => setDeferred(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!deferred && !ios) return null;

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (deferred) {
            await deferred.prompt();
            setDeferred(null);
          } else setTip(true);
        }}
        className={`inline-flex items-center justify-center gap-2 border border-border px-4 py-2 text-[11px] font-bold tracking-[0.22em] uppercase hover:border-foreground ${className}`}
      >
        <Download className="size-3.5" /> Install app
      </button>
      {tip && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80 p-5 sm:items-center"
          onClick={() => setTip(false)}
        >
          <div
            className="w-full max-w-sm border border-border bg-void p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-black tracking-tight uppercase">Install Monolith</h3>
              <button type="button" aria-label="Close" onClick={() => setTip(false)}>
                <X className="size-4" />
              </button>
            </div>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
              <li>Tap the Share button in Safari.</li>
              <li>Choose “Add to Home Screen”.</li>
              <li>Tap Add. Monolith opens full screen from your home screen.</li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
