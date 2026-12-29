"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Mic, Pause, Play, Square, Upload, Volume2 } from "lucide-react";
import { ConfigFormTool } from "@/components/tools/phaseTools/ConfigFormTool";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  GUITAR_STRINGS,
  PIANO_KEYS,
  UKULELE_STRINGS,
  bpmFromTaps,
  convertSubtitle,
  frequencyToNote,
  noteFrequency,
  parseSubtitleCues,
  serializeSrt,
  shiftSubtitleCues,
  type InstrumentString,
} from "@/lib/engines/phase32";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass =
  "min-h-40 w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base leading-relaxed text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

const SAMPLE_SRT = `1
00:00:01,000 --> 00:00:03,500
Welcome to the local subtitle tools.

2
00:00:04,000 --> 00:00:06,200
Everything stays in your browser.`;

function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
      {message}
    </div>
  );
}

function playTone(frequency: number, duration = 0.45, type: OscillatorType = "sine", volume = 0.22) {
  const AudioCtor = window.AudioContext;
  if (!AudioCtor) return;
  const ctx = new AudioCtor();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.05);
  window.setTimeout(() => void ctx.close(), (duration + 0.2) * 1000);
}

function triggerDownload(url: string, fileName: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
}

/* ── Media playback tools ───────────────────────────────────────────────── */

function LocalMediaPlayer({ kind }: { kind: "audio" | "video" }) {
  const [url, setUrl] = useState("");
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; type: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speed, setSpeed] = useState("1");
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const urlRef = useRef("");

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const onFile = (file?: File) => {
    if (!file) return;
    if (file.size > 500 * 1024 * 1024) {
      setError("Choose a file under 500 MB for smooth browser playback.");
      return;
    }
    if (!file.type.startsWith(`${kind}/`) && !/\.(mp3|wav|ogg|m4a|flac|mp4|webm|mov|mkv)$/i.test(file.name)) {
      setError(kind === "audio" ? "Choose an audio file such as MP3, WAV, OGG or M4A." : "Choose a video file such as MP4, WebM or MOV.");
      return;
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const next = URL.createObjectURL(file);
    urlRef.current = next;
    setUrl(next);
    setFileInfo({ name: file.name, size: file.size, type: file.type || kind });
    setError(null);
  };

  useEffect(() => {
    if (mediaRef.current) mediaRef.current.playbackRate = Number(speed) || 1;
  }, [speed, url]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor={`${kind}-file`} className={labelClass}>{kind === "audio" ? "Audio file" : "Video file"}</label>
          <label htmlFor={`${kind}-file`} className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)]">
            <Upload className="size-4" aria-hidden="true" />
            {fileInfo ? "Choose a different file" : `Choose a local ${kind} file`}
          </label>
          <input id={`${kind}-file`} type="file" accept={`${kind}/*`} className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {error && <ErrorAlert message={error} />}
        {fileInfo && (
          <div className={`${cardClass} space-y-1 text-sm`}>
            <p className="break-all font-medium text-[var(--text-primary)]">{fileInfo.name}</p>
            <p className="text-[var(--text-secondary)]">{(fileInfo.size / (1024 * 1024)).toFixed(2)} MB · {fileInfo.type || kind}</p>
          </div>
        )}
        <div className="max-w-40 space-y-1.5">
          <label htmlFor={`${kind}-speed`} className={labelClass}>Playback speed</label>
          <select id={`${kind}-speed`} value={speed} onChange={(e) => setSpeed(e.target.value)} className={selectClass}>
            {[["0.5", "0.5×"], ["0.75", "0.75×"], ["1", "Normal"], ["1.25", "1.25×"], ["1.5", "1.5×"], ["2", "2×"]].map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <p className="text-xs text-[var(--text-muted)]">The file is opened with a local object URL. Nothing is uploaded to a server.</p>
      </div>
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        {url ? (
          kind === "audio" ? (
            <audio ref={mediaRef as React.RefObject<HTMLAudioElement>} controls src={url} className="w-full" onLoadedMetadata={() => { if (mediaRef.current) mediaRef.current.playbackRate = Number(speed) || 1; }} />
          ) : (
            <video ref={mediaRef as React.RefObject<HTMLVideoElement>} controls playsInline src={url} className="max-h-[420px] w-full rounded-xl" onLoadedMetadata={() => { if (mediaRef.current) mediaRef.current.playbackRate = Number(speed) || 1; }} />
          )
        ) : (
          <p className="text-sm text-[var(--text-muted)]">Choose a {kind} file from your device to start playback.</p>
        )}
      </div>
    </div>
  );
}

export function AudioPlayerOnline() {
  return <LocalMediaPlayer kind="audio" />;
}

export function VideoPlayerOnline() {
  return <LocalMediaPlayer kind="video" />;
}

/* ── Audio visualizer ───────────────────────────────────────────────────── */

export function AudioVisualizer() {
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const urlRef = useRef("");

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (sourceRef.current) sourceRef.current.disconnect();
      if (ctxRef.current) void ctxRef.current.close();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rootStyles = getComputedStyle(document.documentElement);
    const accent = rootStyles.getPropertyValue("--accent-primary").trim() || "currentColor";
    const background = rootStyles.getPropertyValue("--bg-card").trim() || "transparent";
    const data = new Uint8Array(analyser.frequencyBinCount);
    const render = () => {
      rafRef.current = requestAnimationFrame(render);
      analyser.getByteFrequencyData(data);
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const bars = 64;
      const step = Math.floor(data.length / bars) || 1;
      const barWidth = canvas.width / bars;
      ctx.fillStyle = accent;
      for (let index = 0; index < bars; index += 1) {
        const value = data[index * step] ?? 0;
        const height = Math.max(4, (value / 255) * canvas.height * 0.92);
        ctx.fillRect(index * barWidth + 2, canvas.height - height, Math.max(2, barWidth - 4), height);
      }
    };
    render();
  }, []);

  const stop = () => {
    audioRef.current?.pause();
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setActive(false);
  };

  const start = async () => {
    if (!audioRef.current || !url) return;
    setError(null);
    try {
      if (!ctxRef.current) {
        const AudioCtor = window.AudioContext;
        if (!AudioCtor) throw new Error("Web Audio is not supported in this browser.");
        const ctx = new AudioCtor();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        const source = ctx.createMediaElementSource(audioRef.current);
        source.connect(analyser);
        analyser.connect(ctx.destination);
        ctxRef.current = ctx;
        analyserRef.current = analyser;
        sourceRef.current = source;
      }
      await ctxRef.current.resume();
      await audioRef.current.play();
      setActive(true);
      draw();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start audio playback. Try selecting the file again.");
    }
  };

  const onFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setError("Choose an audio file such as MP3, WAV or OGG.");
      return;
    }
    stop();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const next = URL.createObjectURL(file);
    urlRef.current = next;
    setUrl(next);
    setFileName(file.name);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="visualizer-file" className={labelClass}>Audio file</label>
          <input id="visualizer-file" type="file" accept="audio/*" onChange={(e) => onFile(e.target.files?.[0])} className="block w-full text-sm text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-2 file:text-sm file:font-medium file:text-[var(--accent-contrast)]" />
        </div>
        {!active ? (
          <button type="button" onClick={() => void start()} disabled={!url} className={primaryButton}><Play className="size-4" aria-hidden="true" /> Play &amp; visualize</button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}><Pause className="size-4" aria-hidden="true" /> Stop</button>
        )}
      </div>
      {error && <ErrorAlert message={error} />}
      <canvas ref={canvasRef} width={960} height={320} aria-label="Audio frequency visualizer" className="h-52 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
      {url && (
        <audio ref={audioRef} src={url} controls className="w-full" onEnded={() => { setActive(false); if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); }} />
      )}
      <p className="text-xs text-[var(--text-muted)]">{fileName ? `Loaded: ${fileName}` : "Load a local audio file to visualize its frequency spectrum. No uploads."}</p>
    </div>
  );
}

/* ── BPM counter and metronome ──────────────────────────────────────────── */

export function BpmCounter() {
  const [taps, setTaps] = useState<number[]>([]);

  const tap = () => {
    const now = performance.now();
    setTaps((previous) => {
      const next = [...previous, now].slice(-16);
      return next;
    });
  };

  const outcome = useMemo(() => {
    if (taps.length < 2) return null;
    try {
      const recent = taps.slice(-8);
      return { result: bpmFromTaps(recent), error: null as string | null };
    } catch (err) {
      return { result: null, error: err instanceof Error ? err.message : "Tap again to measure the tempo." };
    }
  }, [taps]);

  const error = outcome?.error ?? null;

  return (
    <div className="space-y-4">
      <div className={`${cardClass} flex flex-col items-center gap-4 py-8 text-center`}>
        <div className="font-mono text-5xl font-semibold text-[var(--text-primary)]">{outcome?.result ? Math.round(outcome.result.bpm) : "--"}</div>
        <div className="text-sm text-[var(--text-secondary)]">beats per minute</div>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={tap} className={`${primaryButton} px-8 py-3 text-base`}><Mic className="size-4" aria-hidden="true" /> Tap the beat</button>
          <button type="button" onClick={() => setTaps([])} className={secondaryButton}>Reset</button>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Tapped {taps.length} time{taps.length === 1 ? "" : "s"}. Tap steadily for a few seconds.</p>
      </div>
      {error && <ErrorAlert message={error} />}
      {outcome?.result && (
        <div className={cardClass}>
          <p className="text-sm text-[var(--text-secondary)]">
            Tempo: <span className="font-mono text-[var(--text-primary)]">{outcome.result.bpm} BPM</span> · Average interval: <span className="font-mono text-[var(--text-primary)]">{outcome.result.averageIntervalMs} ms</span> · Taps used: {outcome.result.tapCount}
          </p>
        </div>
      )}
    </div>
  );
}

export function Metronome() {
  const [bpm, setBpm] = useState(100);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const beatRef = useRef(0);

  const tick = useCallback(() => {
    const current = beatRef.current % beatsPerBar;
    beatRef.current += 1;
    setBeat(current);
    playTone(current === 0 ? 1320 : 880, 0.06, "square", current === 0 ? 0.3 : 0.18);
  }, [beatsPerBar]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
      return;
    }
    beatRef.current = 0;
    tick();
    intervalRef.current = window.setInterval(tick, 60000 / bpm);
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [bpm, running, tick]);

  return (
    <div className="space-y-4">
      <div className={`${cardClass} space-y-4`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className={labelClass}>Tempo</p>
            <p className="font-mono text-3xl font-semibold text-[var(--text-primary)]">{bpm} BPM</p>
          </div>
          <div className="flex gap-2">
            {Array.from({ length: beatsPerBar }, (_, index) => (
              <span key={index} className={`size-4 rounded-full border border-[var(--border-subtle)] ${running && beat === index ? "bg-[var(--accent-primary)]" : "bg-[var(--bg-card)]"}`} />
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="metronome-bpm" className={labelClass}>BPM (40–240)</label>
            <input id="metronome-bpm" type="range" min={40} max={240} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="metronome-beats" className={labelClass}>Beats per bar</label>
            <select id="metronome-beats" value={beatsPerBar} onChange={(e) => setBeatsPerBar(Number(e.target.value))} className={selectClass}>
              {[2, 3, 4, 5, 6, 7].map((value) => <option key={value} value={value}>{value} beats</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setRunning((value) => !value)} className={running ? secondaryButton : primaryButton}>
            {running ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
            {running ? "Stop metronome" : "Start metronome"}
          </button>
          <button type="button" onClick={() => { setRunning(false); setBeat(-1); }} className={secondaryButton}>Reset</button>
        </div>
      </div>
      <p className="text-xs text-[var(--text-muted)]">The first beat of each bar is accented. Sound is synthesized locally with Web Audio.</p>
    </div>
  );
}

/* ── Piano, tone generator, speaker test ────────────────────────────────── */

export function OnlinePiano() {
  const [showLabels, setShowLabels] = useState(true);
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Tap any key to hear a synthesized note. Each key uses an equal-tempered frequency from A4 = 440 Hz.</p>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
        {PIANO_KEYS.map((note) => {
          const isSharp = note.includes("#");
          const frequency = noteFrequency(note);
          return (
            <button
              key={note}
              type="button"
              onClick={() => playTone(frequency, 0.7, "triangle", 0.25)}
              aria-label={`Play ${note}`}
              className={`flex h-24 flex-col items-center justify-between rounded-xl border p-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                isSharp
                  ? "border-[var(--border-strong)] bg-[var(--text-primary)] text-[var(--bg-card)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              }`}
            >
              <span>{showLabels ? note : ""}</span>
              <span className="font-mono text-[10px] opacity-70">{Math.round(frequency)} Hz</span>
            </button>
          );
        })}
      </div>
      <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
        <input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} className="accent-[var(--accent-primary)]" />
        Show note names on keys
      </label>
    </div>
  );
}

export function ToneGenerator() {
  const [frequency, setFrequency] = useState(440);
  const [waveform, setWaveform] = useState<OscillatorType>("sine");
  const [volume, setVolume] = useState(35);
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const [error, setError] = useState<string | null>(null);

  const note = useMemo(() => {
    try {
      return frequencyToNote(frequency);
    } catch {
      return null;
    }
  }, [frequency]);

  const stop = useCallback(() => {
    try {
      oscRef.current?.stop();
    } catch {
      // Oscillator may already be stopped.
    }
    oscRef.current?.disconnect();
    gainRef.current?.disconnect();
    if (ctxRef.current) void ctxRef.current.close();
    ctxRef.current = null;
    oscRef.current = null;
    gainRef.current = null;
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(volume / 100, ctxRef.current.currentTime, 0.02);
    }
  }, [volume]);

  useEffect(() => {
    if (oscRef.current) oscRef.current.type = waveform;
  }, [waveform]);

  useEffect(() => {
    if (oscRef.current) oscRef.current.frequency.value = Math.max(20, Math.min(20000, frequency));
  }, [frequency]);

  useEffect(() => stop, [stop]);

  const start = async () => {
    setError(null);
    try {
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) throw new Error("Web Audio is not supported in this browser.");
      const ctx = new AudioCtor();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = waveform;
      oscillator.frequency.value = Math.max(20, Math.min(20000, frequency));
      gain.gain.value = volume / 100;
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start();
      ctxRef.current = ctx;
      oscRef.current = oscillator;
      gainRef.current = gain;
      setPlaying(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the tone generator.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="tone-freq" className={labelClass}>Frequency: {frequency} Hz</label>
          <input id="tone-freq" type="range" min={20} max={20000} step={1} value={frequency} onChange={(e) => setFrequency(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
          <input aria-label="Frequency numeric input" type="number" min={20} max={20000} value={frequency} onChange={(e) => setFrequency(Number(e.target.value) || 440)} className={inputClass} />
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="tone-wave" className={labelClass}>Waveform</label>
            <select id="tone-wave" value={waveform} onChange={(e) => setWaveform(e.target.value as OscillatorType)} className={selectClass}>
              <option value="sine">Sine</option>
              <option value="square">Square</option>
              <option value="triangle">Triangle</option>
              <option value="sawtooth">Sawtooth</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="tone-volume" className={labelClass}>Volume: {volume}%</label>
            <input id="tone-volume" type="range" min={0} max={100} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
          </div>
        </div>
      </div>
      {note && <p className="font-mono text-sm text-[var(--text-secondary)]">Nearest note: {note.note} ({note.cents >= 0 ? "+" : ""}{note.cents} cents)</p>}
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap gap-2">
        {!playing ? (
          <button type="button" onClick={() => void start()} className={primaryButton}><Play className="size-4" aria-hidden="true" /> Play tone</button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}><Square className="size-4" aria-hidden="true" /> Stop tone</button>
        )}
        <button type="button" onClick={() => setFrequency(440)} className={secondaryButton}>A4 = 440 Hz</button>
        <button type="button" onClick={() => setFrequency(1000)} className={secondaryButton}>1000 Hz</button>
      </div>
      <p className="text-xs text-[var(--text-muted)]">Start with a low volume. Prolonged loud tones can damage hearing and speakers.</p>
    </div>
  );
}

export function SpeakerTest() {
  const [channel, setChannel] = useState<"left" | "right" | "both">("both");
  const [frequency, setFrequency] = useState(440);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    setError(null);
    try {
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) throw new Error("Web Audio is not supported in this browser.");
      const ctx = new AudioCtor();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = 0.18;
      oscillator.connect(gain);
      if (typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = channel === "left" ? -1 : channel === "right" ? 1 : 0;
        gain.connect(panner).connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      const now = ctx.currentTime;
      oscillator.start(now);
      oscillator.stop(now + 1.5);
      setPlaying(true);
      window.setTimeout(() => {
        setPlaying(false);
        void ctx.close();
      }, 1600);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not play the test tone.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="speaker-channel" className={labelClass}>Output channel</label>
          <select id="speaker-channel" value={channel} onChange={(e) => setChannel(e.target.value as "left" | "right" | "both")} className={selectClass}>
            <option value="left">Left speaker only</option>
            <option value="right">Right speaker only</option>
            <option value="both">Both speakers</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="speaker-freq" className={labelClass}>Test tone frequency (Hz)</label>
          <input id="speaker-freq" type="number" min={40} max={12000} value={frequency} onChange={(e) => setFrequency(Math.max(40, Math.min(12000, Number(e.target.value) || 440)))} className={inputClass} />
        </div>
      </div>
      {error && <ErrorAlert message={error} />}
      <button type="button" onClick={play} disabled={playing} className={primaryButton}>
        <Volume2 className="size-4" aria-hidden="true" /> {playing ? "Playing test tone…" : "Play 1.5 second test tone"}
      </button>
      <p className="text-xs text-[var(--text-muted)]">Check that sound comes from the expected side. Use headphones at low volume for the left/right test.</p>
    </div>
  );
}

/* ── Subtitle tools ─────────────────────────────────────────────────────── */

export function SrtTimeShifter() {
  return (
    <ConfigFormTool
      slug="srt-time-shifter"
      config={{
        fields: [
          { id: "subtitle", label: "SRT subtitle text", type: "textarea", defaultValue: SAMPLE_SRT, rows: 10, wide: true },
          { id: "shift", label: "Shift in seconds (negative moves earlier)", type: "number", defaultValue: "1.5", step: 0.1, help: "Positive values delay subtitles; negative values start them earlier." },
        ],
        live: true,
        outputLabel: "Shifted SRT",
        fileName: "shifted.srt",
        mimeType: "text/plain",
        run: (v) => {
          const { cues } = parseSubtitleCues(v.subtitle);
          const shifted = shiftSubtitleCues(cues, Number(v.shift) * 1000).filter((cue) => cue.endMs > cue.startMs);
          if (shifted.length === 0) throw new Error("Every cue moved before zero. Choose a smaller negative shift.");
          return serializeSrt(shifted);
        },
      }}
    />
  );
}

export function SrtToVtt() {
  return (
    <ConfigFormTool
      slug="srt-to-vtt"
      config={{
        fields: [
          { id: "subtitle", label: "SRT subtitle text", type: "textarea", defaultValue: SAMPLE_SRT, rows: 10, wide: true },
      ],
        live: true,
        outputLabel: "WebVTT output",
        fileName: "captions.vtt",
        mimeType: "text/vtt",
        run: (v) => convertSubtitle(v.subtitle, "vtt").output,
      }}
    />
  );
}

export function VttToSrt() {
  return (
    <ConfigFormTool
      slug="vtt-to-srt"
      config={{
        fields: [
          {
            id: "subtitle",
            label: "WebVTT subtitle text",
            type: "textarea",
            defaultValue: `WEBVTT\n\n00:00:01.000 --> 00:00:03.500\nWelcome to the local subtitle tools.\n\n00:00:04.000 --> 00:00:06.200\nEverything stays in your browser.`,
            rows: 10,
            wide: true,
          },
        ],
        live: true,
        outputLabel: "SRT output",
        fileName: "captions.srt",
        run: (v) => convertSubtitle(v.subtitle, "srt").output,
      }}
    />
  );
}

export function SubtitleEditor() {
  const [text, setText] = useState(SAMPLE_SRT);
  const parsed = useMemo(() => {
    try {
      const result = parseSubtitleCues(text);
      return { cues: result.cues, format: result.format, error: null as string | null };
    } catch (err) {
      return { cues: [], format: "srt" as const, error: err instanceof Error ? err.message : "Could not parse subtitles." };
    }
  }, [text]);

  const normalized = useMemo(() => {
    if (parsed.error) return "";
    try {
      return parsed.format === "vtt" ? convertSubtitle(text, "vtt").output : serializeSrt(parsed.cues);
    } catch {
      return "";
    }
  }, [parsed, text]);

  const normalize = () => {
    if (!normalized) return;
    setText(normalized);
  };

  const formatTime = (ms: number) => {
    const safe = Math.max(0, ms);
    const totalSeconds = Math.floor(safe / 1000);
    const millis = safe % 1000;
    return `${String(Math.floor(totalSeconds / 3600)).padStart(2, "0")}:${String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="subtitle-editor-input" className={labelClass}>Subtitle source (SRT or WebVTT)</label>
          <textarea id="subtitle-editor-input" value={text} onChange={(e) => setText(e.target.value)} className={`${textareaClass} min-h-80`} spellCheck={false} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={normalize} disabled={!normalized} className={primaryButton}>Normalize &amp; renumber</button>
          <ResultActions value={normalized} fileName={parsed.format === "vtt" ? "edited.vtt" : "edited.srt"} mimeType="text/plain" />
        </div>
        {parsed.error && <ErrorAlert message={parsed.error} />}
        <p className="text-xs text-[var(--text-muted)]">Edit timings and text directly. The cue list updates as you type and never leaves this browser.</p>
      </div>
      <div className={`${cardClass} space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Cue preview</h2>
          <span className="font-mono text-xs text-[var(--text-muted)]">{parsed.cues.length} cue{parsed.cues.length === 1 ? "" : "s"} · {parsed.format.toUpperCase()}</span>
        </div>
        {parsed.cues.length === 0 && !parsed.error && <p className="text-sm text-[var(--text-muted)]">Add a cue with a timestamp line such as 00:00:01,000 --&gt; 00:00:03,000.</p>}
        <div className="max-h-[480px] space-y-2 overflow-auto pr-1">
          {parsed.cues.map((cue, index) => (
            <div key={`${cue.startMs}-${index}`} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[var(--text-muted)]">
                <span>#{index + 1}</span>
                <span>{formatTime(cue.startMs)} → {formatTime(cue.endMs)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-base text-[var(--text-primary)]">{cue.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Tuners ─────────────────────────────────────────────────────────────── */

function detectPitch(analyser: AnalyserNode, sampleRate: number): number | null {
  const raw = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(raw);
  let rms = 0;
  for (let index = 0; index < raw.length; index += 1) rms += raw[index] * raw[index];
  if (Math.sqrt(rms / raw.length) < 0.012) return null;
  const decimation = 4;
  const samples = new Float32Array(Math.floor(raw.length / decimation));
  for (let index = 0; index < samples.length; index += 1) samples[index] = raw[index * decimation];
  const effectiveRate = sampleRate / decimation;
  const minLag = Math.max(2, Math.floor(effectiveRate / 1200));
  const maxLag = Math.min(samples.length - 2, Math.floor(effectiveRate / 55));
  let bestLag = -1;
  let bestCorrelation = 0;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;
    let energy = 0;
    const count = samples.length - lag;
    for (let index = 0; index < count; index += 1) {
      correlation += samples[index] * samples[index + lag];
      energy += samples[index + lag] * samples[index + lag];
    }
    const normalized = correlation / Math.sqrt(Math.max(1e-9, energy));
    if (normalized > bestCorrelation) {
      bestCorrelation = normalized;
      bestLag = lag;
    }
  }
  if (bestLag < 0 || bestCorrelation < 0.4) return null;
  return effectiveRate / bestLag;
}

function TunerTool({ strings, title }: { strings: InstrumentString[]; title: string }) {
  const [listening, setListening] = useState(false);
  const [detected, setDetected] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopListening = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (ctxRef.current) void ctxRef.current.close();
    ctxRef.current = null;
    setListening(false);
    setDetected(null);
  }, []);

  useEffect(() => stopListening, [stopListening]);

  const startListening = async () => {
    setError(null);
    setStarting(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone access is not available in this browser.");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) throw new Error("Web Audio is not supported in this browser.");
      const ctx = new AudioCtor();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      streamRef.current = stream;
      ctxRef.current = ctx;
      setListening(true);
      timerRef.current = window.setInterval(() => {
        const pitch = detectPitch(analyser, ctx.sampleRate);
        setDetected(pitch);
      }, 120);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Microphone permission was denied or no microphone is available.");
    } finally {
      setStarting(false);
    }
  };

  const noteInfo = useMemo(() => {
    if (!detected) return null;
    try {
      const note = frequencyToNote(detected);
      let nearest = strings[0];
      let smallestDiff = Number.POSITIVE_INFINITY;
      for (const item of strings) {
        const diff = Math.abs(Math.log2(detected / item.frequency) * 1200);
        if (diff < smallestDiff) {
          smallestDiff = diff;
          nearest = item;
        }
      }
      const centsFromString = Math.round(Math.log2(detected / nearest.frequency) * 1200);
      return { ...note, nearest, centsFromString };
    } catch {
      return null;
    }
  }, [detected, strings]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">{title} reference strings</h2>
        <span className="text-xs text-[var(--text-muted)]">Tap a string to hear its reference pitch</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {strings.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => playTone(item.frequency, 1.2, "triangle", 0.24)}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-center hover:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <div className="text-lg font-semibold text-[var(--text-primary)]">{item.label}</div>
            <div className="font-mono text-xs text-[var(--text-muted)]">{item.frequency.toFixed(2)} Hz</div>
          </button>
        ))}
      </div>
      <div className={`${cardClass} space-y-3 text-center`}>
        <p className={labelClass}>Microphone tuner</p>
        <div className="font-mono text-3xl font-semibold text-[var(--text-primary)]">
          {noteInfo ? `${noteInfo.note}` : listening ? "Listening…" : "—"}
        </div>
        {noteInfo && (
          <p className="text-sm text-[var(--text-secondary)]">
            {Math.abs(noteInfo.cents) <= 5 ? "In tune" : noteInfo.cents < 0 ? "Slightly flat" : "Slightly sharp"} · {noteInfo.cents >= 0 ? "+" : ""}{noteInfo.cents} cents from nearest note · Nearest string: {noteInfo.nearest.label} ({noteInfo.centsFromString >= 0 ? "+" : ""}{noteInfo.centsFromString} cents)
          </p>
        )}
        {error && <ErrorAlert message={error} />}
        <div className="flex flex-wrap justify-center gap-2">
          {!listening ? (
            <button type="button" onClick={() => void startListening()} disabled={starting} className={primaryButton}>
              {starting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
              {starting ? "Requesting microphone…" : "Listen with microphone"}
            </button>
          ) : (
            <button type="button" onClick={stopListening} className={secondaryButton}><Square className="size-4" aria-hidden="true" /> Stop listening</button>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)]">Audio is analysed in real time on this device and is never recorded or uploaded.</p>
      </div>
    </div>
  );
}

export function TunerGuitar() {
  return <TunerTool strings={GUITAR_STRINGS} title="Guitar" />;
}

export function TunerUkulele() {
  return <TunerTool strings={UKULELE_STRINGS} title="Ukulele" />;
}

/* ── Recorder ───────────────────────────────────────────────────────────── */

export function WebcamRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Camera and microphone permission was denied or no device is available.");
    }
  };

  const startRecording = () => {
    if (!streamRef.current) {
      setError("Start the camera first.");
      return;
    }
    setError(null);
    try {
      const recorder = new MediaRecorder(streamRef.current);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        if (videoUrl) URL.revokeObjectURL(videoUrl);
        setVideoUrl(URL.createObjectURL(blob));
      };
      recorderRef.current = recorder;
      setSeconds(0);
      recorder.start();
      setRecording(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start video recording in this browser.");
    }
  };

  const stopRecording = () => {
    try {
      recorderRef.current?.stop();
    } catch {
      // Recorder may already be stopped.
    }
    setRecording(false);
  };

  const stopCamera = () => {
    if (recording) stopRecording();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setReady(false);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <video ref={videoRef} muted playsInline aria-label="Camera preview" className={`aspect-video w-full object-cover ${ready ? "" : "hidden"}`} />
          {!ready && <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-[var(--text-muted)]">Start the camera to preview and record a local video clip.</div>}
        </div>
        {error && <ErrorAlert message={error} />}
        <div className="flex flex-wrap gap-2">
          {!ready ? (
            <button type="button" onClick={() => void startCamera()} className={primaryButton}>Start camera</button>
          ) : (
            <>
              {!recording ? (
                <button type="button" onClick={startRecording} className={primaryButton}><Play className="size-4" aria-hidden="true" /> Start recording</button>
              ) : (
                <button type="button" onClick={stopRecording} className={secondaryButton}><Square className="size-4" aria-hidden="true" /> Stop ({seconds}s)</button>
              )}
              <button type="button" onClick={stopCamera} className={secondaryButton}>Stop camera</button>
            </>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)]">Video stays in memory as a local object URL until you close the tab. Nothing is uploaded.</p>
      </div>
      <div className={`${cardClass} space-y-3`}>
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Recorded clip</h2>
        {videoUrl ? (
          <>
            <video controls src={videoUrl} className="w-full rounded-xl" />
            <button type="button" onClick={() => triggerDownload(videoUrl, "webcam-recording.webm")} className={primaryButton}>
              <Download className="size-4" aria-hidden="true" /> Download recording
            </button>
          </>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">Your recording will appear here after you stop.</p>
        )}
      </div>
    </div>
  );
}

/* ── White noise generator ──────────────────────────────────────────────── */

type NoiseKind = "white" | "pink" | "brown";

function fillNoise(data: Float32Array, kind: NoiseKind) {
  if (kind === "white") {
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    return;
  }
  if (kind === "pink") {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let index = 0; index < data.length; index += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[index] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return;
  }
  let last = 0;
  for (let index = 0; index < data.length; index += 1) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[index] = last * 3.5;
  }
}

export function WhiteNoiseGenerator() {
  const [kind, setKind] = useState<NoiseKind>("white");
  const [volume, setVolume] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stop = useCallback(() => {
    try {
      sourceRef.current?.stop();
    } catch {
      // Source may already be stopped.
    }
    sourceRef.current?.disconnect();
    gainRef.current?.disconnect();
    if (ctxRef.current) void ctxRef.current.close();
    ctxRef.current = null;
    sourceRef.current = null;
    gainRef.current = null;
    setPlaying(false);
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(volume / 100, ctxRef.current.currentTime, 0.03);
    }
  }, [volume]);

  const start = async () => {
    setError(null);
    try {
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) throw new Error("Web Audio is not supported in this browser.");
      const ctx = new AudioCtor();
      const buffer = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
      for (let channel = 0; channel < 2; channel += 1) fillNoise(buffer.getChannelData(channel), kind);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = volume / 100;
      source.connect(gain).connect(ctx.destination);
      source.start();
      ctxRef.current = ctx;
      sourceRef.current = source;
      gainRef.current = gain;
      setPlaying(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start white noise playback.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="noise-kind" className={labelClass}>Noise colour</label>
          <select
            id="noise-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as NoiseKind);
              if (playing) {
                stop();
                setPlaying(false);
              }
            }}
            className={selectClass}
          >
            <option value="white">White noise — even across the spectrum</option>
            <option value="pink">Pink noise — softer, balanced</option>
            <option value="brown">Brown noise — deep low rumble</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="noise-volume" className={labelClass}>Volume: {volume}%</label>
          <input id="noise-volume" type="range" min={0} max={100} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
        </div>
      </div>
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap gap-2">
        {!playing ? (
          <button type="button" onClick={() => void start()} className={primaryButton}><Play className="size-4" aria-hidden="true" /> Play noise</button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}><Square className="size-4" aria-hidden="true" /> Stop noise</button>
        )}
      </div>
      <p className="text-xs text-[var(--text-muted)]">Noise is synthesized locally in real time. Keep the volume moderate, especially when using headphones.</p>
    </div>
  );
}
