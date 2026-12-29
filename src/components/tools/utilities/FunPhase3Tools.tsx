"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Trophy } from "lucide-react";
import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import { GeneratorTool } from "@/components/tools/phaseTools/GeneratorTool";
import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import {
  generateBingoCard,
  hasMoves,
  moveBoard,
  spawnTile,
  type Direction,
} from "@/lib/engines/phase28";
import {
  formatCrossword,
  generateBabyNames,
  generateBusinessNames,
  generateCrossword,
  generateHashtags,
  generateLottery,
  generateSudoku,
  generateUsernames,
  generateWordSearch,
  randomColor,
  randomFunPassword,
  randomJoke,
  randomQuote,
  randomTruthOrDare,
  solveSudoku,
  ticTacToeWinner,
} from "@/lib/engines/phase29";

const buttonClass =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-50";
const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-50";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function randomIndex(length: number): number {
  return Math.floor(Math.random() * length);
}

function randomDelay(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function tool(slug: string, config: FormToolConfig) {
  return <ConfigFormTool slug={slug} config={config} />;
}

/* ── Phase 28 ────────────────────────────────────────────────────────────── */

export function Game2048() {
  const emptyBoard = () => Array.from({ length: 4 }, () => Array<number>(4).fill(0));
  const [board, setBoard] = useState<number[][]>(() => spawnTile(spawnTile(emptyBoard())));
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState("Use arrow keys or the buttons to combine tiles.");

  const reset = () => {
    const next = spawnTile(spawnTile(emptyBoard()));
    setBoard(next);
    setScore(0);
    setStatus("Use arrow keys or the buttons to combine tiles.");
  };

  const move = (direction: Direction) => {
    const result = moveBoard(board, direction);
    if (!result.moved) return;
    const next = spawnTile(result.board);
    setBoard(next);
    setScore((s) => s + result.gained);
    const has2048 = next.flat().some((n) => n >= 2048);
    if (has2048) setStatus("You reached 2048! Keep going or start a new game.");
    else if (!hasMoves(next)) setStatus("No moves left. Start a new game.");
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const map: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" };
      const dir = map[event.key];
      if (!dir) return;
      event.preventDefault();
      const result = moveBoard(board, dir);
      if (!result.moved) return;
      const next = spawnTile(result.board);
      setBoard(next);
      setScore((s) => s + result.gained);
      const has2048 = next.flat().some((n) => n >= 2048);
      if (has2048) setStatus("You reached 2048! Keep going or start a new game.");
      else if (!hasMoves(next)) setStatus("No moves left. Start a new game.");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [board]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">{status}</p>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-sm text-[var(--text-primary)]">Score: {score}</span>
          <button type="button" onClick={reset} className={buttonClass}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            New game
          </button>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-sm grid-cols-4 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
        {board.flat().map((value, i) => (
          <div
            key={i}
            className={`flex aspect-square items-center justify-center rounded-xl border font-mono text-xl font-semibold sm:text-2xl ${
              value === 0
                ? "border-[var(--border-subtle)] bg-[var(--bg-card)] text-transparent"
                : value >= 128
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)]"
            }`}
          >
            {value || "·"}
          </div>
        ))}
      </div>
      <div className="mx-auto grid w-40 grid-cols-3 gap-1.5">
        <span />
        <button type="button" onClick={() => move("up")} className={buttonClass} aria-label="Move up">↑</button>
        <span />
        <button type="button" onClick={() => move("left")} className={buttonClass} aria-label="Move left">←</button>
        <button type="button" onClick={() => move("down")} className={buttonClass} aria-label="Move down">↓</button>
        <button type="button" onClick={() => move("right")} className={buttonClass} aria-label="Move right">→</button>
      </div>
    </div>
  );
}

export function BingoCardGenerator() {
  return tool("bingo-card-generator", {
    fields: [
      { id: "words", label: "Entries (one per line or comma separated)", type: "textarea", defaultValue: "Apple\nBanana\nCherry\nDate\nElderberry\nFig\nGrape\nHoneydew\nKiwi\nLemon\nMango\nNectarine\nOrange\nPapaya\nQuince\nRaspberry\nStrawberry\nTomato\nVanilla\nWatermelon\nYam\nZucchini\nApricot\nBlueberry", rows: 6, wide: true },
      { id: "size", label: "Card size", type: "select", defaultValue: "5", options: [{ value: "3", label: "3 × 3" }, { value: "4", label: "4 × 4" }, { value: "5", label: "5 × 5" }] },
    ],
    run: (v) => {
      const size = Number(v.size);
      const words = v.words.split(/[\n,]+/).map((w) => w.trim()).filter(Boolean);
      const card = generateBingoCard(words, size);
      return card.map((row) => row.map((cell) => (cell === null ? "FREE" : cell).padEnd(12)).join(" | ")).join("\n");
    },
    outputLabel: "Bingo card",
    fileName: "bingo-card.txt",
    submitLabel: "Generate bingo card",
  });
}

export function ClickCounter() {
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(50);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor="click-target" className="block text-xs font-medium text-[var(--text-secondary)]">Target clicks</label>
          <input id="click-target" type="number" min={1} value={target} onChange={(e) => setTarget(Math.max(1, Number(e.target.value) || 1))} className="w-28 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)]" />
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{count >= target ? "Target reached!" : `${Math.max(0, target - count)} to go`}</p>
      </div>
      <div className={`${cardClass} text-center`}>
        <div className="text-xs uppercase tracking-wide text-[var(--text-muted)]">Clicks</div>
        <div className="mt-1 font-mono text-5xl font-semibold text-[var(--text-primary)]">{count}</div>
        <div className="mx-auto mt-3 h-2 w-full max-w-sm overflow-hidden rounded-full bg-[var(--bg-card)]">
          <div className="h-full rounded-full bg-[var(--accent-primary)] transition-[width]" style={{ width: `${Math.min(100, (count / target) * 100)}%` }} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCount((c) => c + 1)} className={primaryButton}>Click me</button>
        <button type="button" onClick={() => setCount(0)} className={buttonClass}><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset</button>
      </div>
    </div>
  );
}

/* ── Phase 29: Random and Fun ────────────────────────────────────────────── */

const MEMORY_COLORS = [
  { label: "A", className: "bg-[var(--danger)]" },
  { label: "B", className: "bg-[var(--warning)]" },
  { label: "C", className: "bg-[var(--success)]" },
  { label: "D", className: "bg-[var(--tone-image)]" },
];

export function ColorMemoryGame() {
  const [sequence, setSequence] = useState<number[]>([]);
  const [flash, setFlash] = useState<number | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("Press Start to begin. Watch the colour sequence, then repeat it.");
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSequence = (seq: number[]) => {
    clearTimers();
    setAccepting(false);
    setStep(0);
    setFlash(null);
    setStatus("Watch the sequence…");
    seq.forEach((color, index) => {
      timers.current.push(window.setTimeout(() => setFlash(color), index * 700));
      timers.current.push(window.setTimeout(() => setFlash(null), index * 700 + 450));
    });
    timers.current.push(
      window.setTimeout(() => {
        setAccepting(true);
        setStatus("Your turn — repeat the sequence.");
      }, seq.length * 700)
    );
  };

  const start = () => {
    const seq = [randomIndex(MEMORY_COLORS.length)];
    setSequence(seq);
    playSequence(seq);
  };

  const choose = (color: number) => {
    if (!accepting) return;
    if (sequence[step] !== color) {
      clearTimers();
      setAccepting(false);
      setStatus(`Game over. You completed ${sequence.length - 1} round${sequence.length === 1 ? "" : "s"}. Press Start to play again.`);
      setSequence([]);
      return;
    }
    if (step + 1 === sequence.length) {
      setAccepting(false);
      setStatus("Correct! Preparing the next round…");
      const next = [...sequence, randomIndex(MEMORY_COLORS.length)];
      setSequence(next);
      timers.current.push(window.setTimeout(() => playSequence(next), 700));
    } else {
      setStep(step + 1);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--text-secondary)]" role="status" aria-live="polite">{status}</p>
        <span className="font-mono text-xs text-[var(--text-muted)]">Round {sequence.length || 0}</span>
      </div>
      <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
        {MEMORY_COLORS.map((color, index) => (
          <button
            key={color.label}
            type="button"
            onClick={() => choose(index)}
            disabled={!accepting}
            aria-label={`Colour ${color.label}`}
            className={`flex aspect-square items-center justify-center rounded-2xl border border-[var(--border-subtle)] font-mono text-2xl font-semibold text-[var(--accent-contrast)] transition-[opacity,transform] disabled:cursor-default ${color.className} ${
              flash === index ? "scale-[0.97] opacity-100 ring-4 ring-[var(--accent-primary)]" : flash === null ? "opacity-80" : "opacity-35"
            }`}
          >
            {color.label}
          </button>
        ))}
      </div>
      <button type="button" onClick={start} className={primaryButton}>Start / Restart</button>
    </div>
  );
}

export function CrosswordMaker() {
  return tool("crossword-maker", {
    fields: [
      { id: "entries", label: "Words and clues — one per line as WORD, clue", type: "textarea", defaultValue: "RIVER, Flowing water body\nEARTH, Third planet from the sun\nTIGER, Striped big cat\nTRAIN, Rail vehicle", rows: 8, wide: true },
      { id: "size", label: "Grid size", type: "number", defaultValue: "13", min: 5, max: 25 },
    ],
    run: (v) => formatCrossword(generateCrossword(v.entries, Number(v.size))),
    outputLabel: "Crossword grid and clues",
    fileName: "crossword.txt",
    submitLabel: "Build crossword",
  });
}

export function HashtagIdeasLocal() {
  return tool("hashtag-ideas-local", {
    fields: [
      { id: "topic", label: "Topic or keywords", type: "text", defaultValue: "home cooking" },
      { id: "count", label: "Number of hashtags", type: "number", defaultValue: "15", min: 1, max: 50 },
    ],
    run: (v) => generateHashtags(v.topic, Number(v.count)),
    outputLabel: "Hashtag ideas",
    fileName: "hashtags.txt",
    submitLabel: "Generate hashtags",
  });
}

export function LotteryNumberGenerator() {
  return tool("lottery-number-generator", {
    fields: [
      { id: "count", label: "How many numbers", type: "number", defaultValue: "6", min: 1, max: 100 },
      { id: "min", label: "Minimum", type: "number", defaultValue: "1" },
      { id: "max", label: "Maximum", type: "number", defaultValue: "49" },
      { id: "unique", label: "Unique numbers only", type: "checkbox", defaultValue: "true" },
    ],
    run: (v) => generateLottery(Number(v.count), Number(v.min), Number(v.max), v.unique === "true").join(", "),
    outputLabel: "Lottery numbers",
    fileName: "lottery-numbers.txt",
    submitLabel: "Draw numbers",
  });
}

export function NameGeneratorBaby() {
  return tool("name-generator-baby", {
    fields: [
      { id: "gender", label: "Style", type: "select", defaultValue: "any", options: [{ value: "any", label: "Any" }, { value: "boy", label: "Boy" }, { value: "girl", label: "Girl" }, { value: "neutral", label: "Gender neutral" }] },
      { id: "count", label: "Number of names", type: "number", defaultValue: "12", min: 1, max: 50 },
    ],
    run: (v) => generateBabyNames(v.gender as "boy" | "girl" | "neutral" | "any", Number(v.count)).join("\n"),
    outputLabel: "Baby name ideas",
    fileName: "baby-names.txt",
    submitLabel: "Suggest names",
  });
}

export function NameGeneratorBusiness() {
  return tool("name-generator-business", {
    fields: [
      { id: "industry", label: "Industry or focus keyword", type: "text", defaultValue: "coffee" },
      { id: "count", label: "Number of names", type: "number", defaultValue: "12", min: 1, max: 50 },
    ],
    run: (v) => generateBusinessNames(v.industry, Number(v.count)).join("\n"),
    outputLabel: "Business name ideas",
    fileName: "business-names.txt",
    submitLabel: "Suggest names",
  });
}

export function RandomColorGenerator() {
  return (
    <GeneratorTool slug="random-color-generator" generate={() => { const c = randomColor(); return `${c.hex}\n${c.rgb}\n${c.hsl}`; }} buttonLabel="Generate random color" fileName="random-color.txt">
      <p className="text-sm text-[var(--text-secondary)]">Pick a random colour in HEX, RGB and HSL formats. Copy the format you need.</p>
    </GeneratorTool>
  );
}

export function RandomJokeLocal() {
  return (
    <GeneratorTool slug="random-joke-local" generate={() => randomJoke()} buttonLabel="Tell me a joke" fileName="joke.txt">
      <p className="text-sm text-[var(--text-secondary)]">A small offline collection of clean programmer and everyday jokes. No network request is made.</p>
    </GeneratorTool>
  );
}

export function RandomPasswordFun() {
  return tool("random-password-fun", {
    fields: [
      { id: "words", label: "Number of words (2–8)", type: "number", defaultValue: "4", min: 2, max: 8 },
      { id: "number", label: "Add a two-digit number", type: "checkbox", defaultValue: "true" },
      { id: "separator", label: "Separator", type: "text", defaultValue: "-" },
    ],
    run: (v) => randomFunPassword(Number(v.words), v.number === "true", v.separator),
    outputLabel: "Memorable fun password",
    fileName: "fun-password.txt",
    submitLabel: "Generate password",
  });
}

export function RandomQuoteLocal() {
  return (
    <GeneratorTool slug="random-quote-local" generate={() => randomQuote()} buttonLabel="Show a quote" fileName="quote.txt">
      <p className="text-sm text-[var(--text-secondary)]">Draw from a local list of short quotes with attributions. Works offline.</p>
    </GeneratorTool>
  );
}

export function ReactionTimeTest() {
  const [phase, setPhase] = useState<"idle" | "waiting" | "ready" | "early" | "result">("idle");
  const [result, setResult] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const timeoutRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const clear = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };
  useEffect(() => () => clear(), []);

  const begin = () => {
    clear();
    setResult(null);
    setPhase("waiting");
    const delay = randomDelay(1200, 4000);
    timeoutRef.current = window.setTimeout(() => {
      startRef.current = performance.now();
      setPhase("ready");
    }, delay);
  };

  const handleClick = () => {
    if (phase === "idle" || phase === "result" || phase === "early") {
      begin();
      return;
    }
    if (phase === "waiting") {
      clear();
      setPhase("early");
      return;
    }
    const ms = Math.round(performance.now() - startRef.current);
    setResult(ms);
    setHistory((prev) => [ms, ...prev].slice(0, 8));
    setPhase("result");
  };

  const label =
    phase === "idle" ? "Click to start" :
    phase === "waiting" ? "Wait for green…" :
    phase === "ready" ? "Click now!" :
    phase === "early" ? "Too soon — click to retry" :
    result !== null ? `${result} ms — click to try again` : "Result";

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">Measure simple visual reaction time. Click or tap the pad when it changes colour.</p>
      <button
        type="button"
        onClick={handleClick}
        className={`flex min-h-48 w-full items-center justify-center rounded-2xl border-2 px-4 text-center text-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
          phase === "ready"
            ? "border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]"
            : phase === "waiting"
              ? "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
        }`}
      >
        {label}
      </button>
      {history.length > 0 && (
        <div>
          <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">Recent attempts</div>
          <div className="flex flex-wrap gap-1.5">
            {history.map((ms, i) => (
              <span key={i} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">{ms} ms</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const RPS_CHOICES = ["rock", "paper", "scissors"] as const;
type RpsChoice = (typeof RPS_CHOICES)[number];

export function RockPaperScissors() {
  const [player, setPlayer] = useState<RpsChoice | null>(null);
  const [computer, setComputer] = useState<RpsChoice | null>(null);
  const [result, setResult] = useState("Choose rock, paper or scissors.");
  const [score, setScore] = useState({ wins: 0, losses: 0, draws: 0 });

  const play = (choice: RpsChoice) => {
    const comp = RPS_CHOICES[randomIndex(3)];
    setPlayer(choice);
    setComputer(comp);
    if (choice === comp) {
      setResult("Draw!");
      setScore((s) => ({ ...s, draws: s.draws + 1 }));
    } else if (
      (choice === "rock" && comp === "scissors") ||
      (choice === "paper" && comp === "rock") ||
      (choice === "scissors" && comp === "paper")
    ) {
      setResult("You win!");
      setScore((s) => ({ ...s, wins: s.wins + 1 }));
    } else {
      setResult("Computer wins!");
      setScore((s) => ({ ...s, losses: s.losses + 1 }));
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {RPS_CHOICES.map((choice) => (
          <button key={choice} type="button" onClick={() => play(choice)} className={player === choice ? `${primaryButton} capitalize` : `${buttonClass} capitalize`}>
            {choice}
          </button>
        ))}
      </div>
      <div className={`${cardClass} text-center`}>
        <p className="text-lg font-semibold text-[var(--text-primary)]">{result}</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          You: {player ?? "—"} · Computer: {computer ?? "—"}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--text-secondary)]">
        <span>Wins {score.wins} · Losses {score.losses} · Draws {score.draws}</span>
        <button type="button" onClick={() => { setScore({ wins: 0, losses: 0, draws: 0 }); setPlayer(null); setComputer(null); setResult("Choose rock, paper or scissors."); }} className={buttonClass}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />Reset score
        </button>
      </div>
    </div>
  );
}

export function ScoreboardKeeper() {
  const [teamA, setTeamA] = useState("Team A");
  const [teamB, setTeamB] = useState("Team B");
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]";
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { label: "Home team", name: teamA, setName: setTeamA, score: scoreA, setScore: setScoreA },
          { label: "Away team", name: teamB, setName: setTeamB, score: scoreB, setScore: setScoreB },
        ].map((team) => (
          <div key={team.label} className={cardClass}>
            <label className="block text-xs font-medium text-[var(--text-secondary)]" htmlFor={`score-${team.label}`}>{team.label}</label>
            <input id={`score-${team.label}`} value={team.name} onChange={(e) => team.setName(e.target.value)} className={`${inputClass} mt-1.5`} />
            <div className="mt-4 text-center font-mono text-5xl font-semibold text-[var(--text-primary)]">{team.score}</div>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" onClick={() => team.setScore((s) => Math.max(0, s - 1))} className={buttonClass} aria-label={`Decrease ${team.name}`}><Minus className="h-4 w-4" aria-hidden="true" /></button>
              <button type="button" onClick={() => team.setScore((s) => s + 1)} className={primaryButton} aria-label={`Increase ${team.name}`}><Plus className="h-4 w-4" aria-hidden="true" /></button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => { setScoreA(0); setScoreB(0); }} className={buttonClass}><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset scores</button>
    </div>
  );
}

export function SudokuGenerator() {
  return tool("sudoku-generator", {
    fields: [
      { id: "clues", label: "Clues (17–80)", type: "number", defaultValue: "36", min: 17, max: 80 },
      { id: "seed", label: "Seed (optional)", type: "number", defaultValue: "42" },
    ],
    run: (v) => {
      const result = generateSudoku(Number(v.clues), Number(v.seed));
      return `Puzzle\n${result.puzzle}\n\nSolution\n${result.solution}`;
    },
    outputLabel: "Sudoku puzzle and solution",
    fileName: "sudoku.txt",
    submitLabel: "Generate puzzle",
  });
}

export function SudokuSolver() {
  return (
    <TextTransformStudio
      pendingKey="sudoku-solver"
      actions={[{ id: "solve", label: "Solve Sudoku", run: solveSudoku, primary: true }]}
      sample={"530070000\n600195000\n098000060\n800060003\n400803001\n700020006\n060000280\n000419005\n000080079"}
      placeholder="Paste 81 cells: digits 1–9 and dots or zeros for blanks…"
      inputLabel="Sudoku grid"
      outputLabel="Solved grid"
      downloadFileName="sudoku-solution.txt"
    />
  );
}

export function TallyCounter() {
  const [count, setCount] = useState(0);
  const [label, setLabel] = useState("Tally");
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="tally-label" className="block text-xs font-medium text-[var(--text-secondary)]">Counter label</label>
        <input id="tally-label" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)]" />
      </div>
      <div className={`${cardClass} text-center`}>
        <div className="text-xs uppercase tracking-wide text-[var(--text-muted)]">{label || "Tally"}</div>
        <div className="mt-1 font-mono text-6xl font-semibold text-[var(--text-primary)]">{count}</div>
        <div className="mt-3 font-mono text-sm tracking-[0.3em] text-[var(--accent-primary)]" aria-hidden="true">
          {"|".repeat(Math.min(count, 40))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCount((c) => c + 1)} className={primaryButton}><Plus className="h-4 w-4" aria-hidden="true" />Add one</button>
        <button type="button" onClick={() => setCount((c) => Math.max(0, c - 1))} className={buttonClass}><Minus className="h-4 w-4" aria-hidden="true" />Undo</button>
        <button type="button" onClick={() => setCount(0)} className={buttonClass}><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset</button>
      </div>
    </div>
  );
}

export function TicTacToeOnline() {
  const [board, setBoard] = useState<("X" | "O" | null)[]>(() => Array<null>(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const winner = ticTacToeWinner(board);
  const play = (index: number) => {
    if (board[index] || winner) return;
    const next = [...board];
    next[index] = turn;
    setBoard(next);
    setTurn(turn === "X" ? "O" : "X");
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--text-secondary)]">A local two-player pass-and-play board. No network connection or account is used.</p>
      <div className={`${cardClass} text-center text-base font-medium text-[var(--text-primary)]`}>
        {winner === "draw" ? "It's a draw!" : winner ? `${winner} wins!` : `Turn: ${turn}`}
      </div>
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
        {board.map((cell, index) => (
          <button
            key={index}
            type="button"
            onClick={() => play(index)}
            aria-label={`Cell ${index + 1}${cell ? `, ${cell}` : ", empty"}`}
            className="flex aspect-square items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-mono text-3xl font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            {cell ?? ""}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => { setBoard(Array<null>(9).fill(null)); setTurn("X"); }} className={buttonClass}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />New game
      </button>
    </div>
  );
}

export function TruthOrDareGenerator() {
  const [output, setOutput] = useState("");
  const [kind, setKind] = useState<"truth" | "dare" | "random">("random");
  const draw = () => {
    const r = randomTruthOrDare(kind);
    setOutput(`${r.kind === "truth" ? "Truth" : "Dare"}: ${r.prompt}`);
  };
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="tod-kind" className="block text-xs font-medium text-[var(--text-secondary)]">Choose a category</label>
        <select id="tod-kind" value={kind} onChange={(e) => setKind(e.target.value as "truth" | "dare" | "random")} className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]">
          <option value="random">Random</option>
          <option value="truth">Truth</option>
          <option value="dare">Dare</option>
        </select>
      </div>
      <button type="button" onClick={draw} className={primaryButton}>Draw a prompt</button>
      {output && (
        <div role="status" aria-live="polite" className={`${cardClass} text-base text-[var(--text-primary)]`}>{output}</div>
      )}
    </div>
  );
}

export function UsernameIdeasGenerator() {
  return tool("username-ideas-generator", {
    fields: [
      { id: "base", label: "Name or keyword", type: "text", defaultValue: "aarav" },
      { id: "count", label: "Number of usernames", type: "number", defaultValue: "12", min: 1, max: 50 },
    ],
    run: (v) => generateUsernames(v.base, Number(v.count)).join("\n"),
    outputLabel: "Username ideas",
    fileName: "usernames.txt",
    submitLabel: "Generate usernames",
  });
}

export function WordSearchMaker() {
  return tool("word-search-maker", {
    fields: [
      { id: "words", label: "Words (separate with spaces, commas or new lines)", type: "textarea", defaultValue: "RIVER\nEARTH\nTIGER\nTRAIN\nPLANET\nORBIT", rows: 5, wide: true },
      { id: "size", label: "Grid size", type: "number", defaultValue: "12", min: 6, max: 30 },
      { id: "seed", label: "Seed (optional)", type: "number", defaultValue: "7" },
    ],
    run: (v) => {
      const result = generateWordSearch(v.words, Number(v.size), Number(v.seed));
      const grid = result.grid.map((row) => row.join(" ")).join("\n");
      const words = result.words.join(", ");
      const missing = result.grid.length === 0 ? "" : "";
      return `${grid}\n\nWords to find: ${words}${missing}`;
    },
    outputLabel: "Word search grid",
    fileName: "word-search.txt",
    submitLabel: "Create word search",
  });
}

export { Trophy };
