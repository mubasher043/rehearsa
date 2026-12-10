"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/* Browser speech: text-to-speech for the interviewer, speech-to-text for answers.
   Uses the Web Speech API (best in Chrome and Edge). Typing is always available as a fallback. */

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
};

export function useSpeech() {
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [supported, setSupported] = useState({ tts: false, stt: false });
  const recRef = useRef<Recognition | null>(null);
  const wantRef = useRef(false);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported({ tts: "speechSynthesis" in window, stt: Boolean(w.SpeechRecognition || w.webkitSpeechRecognition) });
  }, []);

  const speak = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }, []);

  const stopSpeaking = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const start = useCallback(() => {
    const w = window as unknown as Record<string, new () => Recognition>;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (e) => {
      let fin = "";
      let tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript + " ";
        else tmp += r[0].transcript;
      }
      if (fin) setFinalText((t) => (t + " " + fin).trim());
      setInterim(tmp);
    };
    // Chrome stops after silence; restart while the user still wants to record.
    rec.onend = () => (wantRef.current ? rec.start() : setListening(false));
    rec.onerror = (e) => {
      if (e.error === "not-allowed") {
        wantRef.current = false;
        setListening(false);
      }
    };
    recRef.current = rec;
    wantRef.current = true;
    rec.start();
    setListening(true);
  }, []);

  const stop = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop();
    setListening(false);
    setInterim("");
  }, []);

  const reset = useCallback((text = "") => {
    setFinalText(text);
    setInterim("");
  }, []);

  return { supported, listening, finalText, interim, setFinalText, speak, stopSpeaking, start, stop, reset };
}
