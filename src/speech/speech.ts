export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.speechSynthesis?.speak === "function";
}

export function stopSpeaking(): void {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
}

export function speak(text: string, onDone?: () => void): boolean {
  if (!canSpeak() || !text.trim()) {
    onDone?.();
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.92;
  utterance.lang = "en-US";
  utterance.onend = () => onDone?.();
  utterance.onerror = () => onDone?.();
  window.speechSynthesis.speak(utterance);
  return true;
}

type RecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function recognitionCtor(): (new () => RecognitionInstance) | null {
  if (typeof window === "undefined") return null;
  const candidate = window as Window & {
    SpeechRecognition?: new () => RecognitionInstance;
    webkitSpeechRecognition?: new () => RecognitionInstance;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

export function recognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

export function startListening(
  onFinal: (transcript: string) => void,
  onStatus: (message: string) => void,
): () => void {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    onStatus("This browser does not offer voice commands. Buttons and the keyboard still work.");
    return () => {};
  }
  let stopped = false;
  const recognition = new Ctor();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = "en-US";
  recognition.onresult = (event) => {
    const last = event.results[event.results.length - 1];
    if (last?.isFinal) onFinal(last[0].transcript);
  };
  recognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      stopped = true;
      onStatus("Microphone permission is off. Buttons and the keyboard still work.");
    }
  };
  recognition.onend = () => {
    if (stopped) return;
    try {
      recognition.start();
    } catch {
      stopped = true;
    }
  };
  try {
    recognition.start();
    onStatus("Voice commands are listening. Some browsers send speech to their own recognition service.");
  } catch {
    onStatus("Voice commands could not start. Buttons and the keyboard still work.");
  }
  return () => {
    stopped = true;
    try {
      recognition.stop();
    } catch {
      /* already stopped */
    }
  };
}
