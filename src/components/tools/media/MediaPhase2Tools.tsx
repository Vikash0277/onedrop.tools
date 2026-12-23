"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Download, Mic, Monitor, Square, Video } from "lucide-react";

const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
      {message}
    </div>
  );
}

export function VoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      setSeconds(0);
      rec.start();
      setRecording(true);
    } catch {
      setError("Microphone permission was denied or no microphone is available.");
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button type="button" onClick={() => void start()} className={primaryButton}>
            <Mic className="size-3.5" aria-hidden="true" />
            Start recording
          </button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}>
            <Square className="size-3.5" aria-hidden="true" />
            Stop ({seconds}s)
          </button>
        )}
      </div>
      {audioUrl && (
        <div className={`${cardClass} space-y-3`}>
          <audio controls src={audioUrl} className="w-full" />
          <a href={audioUrl} download="voice-recording.webm" className={primaryButton}>
            <Download className="size-3.5" aria-hidden="true" />
            Download recording
          </a>
        </div>
      )}
    </div>
  );
}

export function ScreenRecorder() {
  const [recording, setRecording] = useState(false);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: includeAudio,
      });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "video/webm" });
        setVideoUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
      };
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (rec.state !== "inactive") rec.stop();
      });
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setError("Screen capture was cancelled or is unsupported in this browser.");
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap items-center gap-4">
        {!recording ? (
          <button type="button" onClick={() => void start()} className={primaryButton}>
            <Monitor className="size-3.5" aria-hidden="true" />
            Start screen recording
          </button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}>
            <Square className="size-3.5" aria-hidden="true" />
            Stop recording
          </button>
        )}
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input type="checkbox" checked={includeAudio} onChange={(e) => setIncludeAudio(e.target.checked)} />
          <span>Capture tab/system audio if supported</span>
        </label>
      </div>
      {videoUrl && (
        <div className={`${cardClass} space-y-3`}>
          <video controls src={videoUrl} className="max-h-80 w-full rounded-xl" />
          <a href={videoUrl} download="screen-recording.webm" className={primaryButton}>
            <Download className="size-3.5" aria-hidden="true" />
            Download WebM
          </a>
        </div>
      )}
    </div>
  );
}

export function MicrophoneTest() {
  const [active, setActive] = useState(false);
  const [level, setLevel] = useState(0);
  const [deviceLabel, setDeviceLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setActive(false);
    setLevel(0);
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setDeviceLabel(stream.getAudioTracks()[0]?.label || "Default Microphone");
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setActive(true);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((s, v) => s + v, 0) / data.length;
        setLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setError("Microphone access was denied or no microphone was detected.");
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="flex items-center gap-3">
        {!active ? (
          <button type="button" onClick={() => void start()} className={primaryButton}>
            <Mic className="size-3.5" aria-hidden="true" />
            Test microphone
          </button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}>
            <Square className="size-3.5" aria-hidden="true" />
            Stop test
          </button>
        )}
        {deviceLabel && <span className="text-xs text-[var(--text-secondary)]">{deviceLabel}</span>}
      </div>
      <div className={cardClass}>
        <p className="text-xs text-[var(--text-muted)]">Live input level: {level}%</p>
        <div className="mt-2 h-4 w-full overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          <div
            className="h-full bg-[var(--accent-primary)] transition-all duration-75"
            style={{ width: `${level}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function WebcamTest() {
  const [active, setActive] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [resolution, setResolution] = useState("");
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
    setResolution("");
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const settings = stream.getVideoTracks()[0]?.getSettings();
      if (settings?.width && settings?.height) {
        setResolution(`${settings.width} × ${settings.height}`);
      }
      setActive(true);
    } catch {
      setError("Camera access was denied or no webcam was found.");
    }
  };

  const snapshot = () => {
    const video = videoRef.current;
    if (!video || !active) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "webcam-snapshot.png";
    link.click();
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap items-center gap-3">
        {!active ? (
          <button type="button" onClick={() => void start()} className={primaryButton}>
            <Video className="size-3.5" aria-hidden="true" />
            Start webcam test
          </button>
        ) : (
          <>
            <button type="button" onClick={stop} className={secondaryButton}>
              <Square className="size-3.5" aria-hidden="true" />
              Stop camera
            </button>
            <button type="button" onClick={snapshot} className={primaryButton}>
              <Camera className="size-3.5" aria-hidden="true" />
              Take snapshot PNG
            </button>
          </>
        )}
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
          <span>Mirror preview</span>
        </label>
        {resolution && <span className="ml-auto font-mono text-xs text-[var(--text-muted)]">{resolution}</span>}
      </div>
      <div className={`${cardClass} flex min-h-64 items-center justify-center overflow-hidden`}>
        <video
          ref={videoRef}
          muted
          playsInline
          className={`max-h-96 w-full rounded-xl object-contain ${mirror ? "-scale-x-100" : ""} ${active ? "block" : "hidden"}`}
        />
        {!active && (
          <p className="text-sm text-[var(--text-secondary)]">
            Click Start webcam test to preview your camera locally.
          </p>
        )}
      </div>
    </div>
  );
}
