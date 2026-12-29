import { hexToRgb, rgbToHsl } from "./color";
import { simulateColorVision } from "./developerPhase4";

/* ── Local content banks ─────────────────────────────────────────────────── */

const JOKES = [
  "Why do programmers prefer dark mode? Because light attracts bugs.",
  "I told my computer I needed a break, and it said: no problem, I'll go to sleep.",
  "Why did the developer go broke? Because they used up all their cache.",
  "There are 10 types of people: those who understand binary and those who do not.",
  "Why was the JavaScript developer sad? Because they did not know how to null their feelings.",
  "A SQL query walks into a bar, goes up to two tables and asks: may I join you?",
  "Why do Java developers wear glasses? Because they do not C sharp.",
  "Debugging: being the detective in a crime film where you are also the culprit.",
  "Why did the function return? Because it was called.",
  "My password is the last eight digits of pi. Good luck guessing which eight.",
  "Why did the robot get rejected? It had a bad byte.",
  "What is a computer's favourite snack? Microchips.",
];

const QUOTES = [
  { text: "Well done is better than well said.", author: "Benjamin Franklin" },
  { text: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
  { text: "The best way to predict the future is to invent it.", author: "Alan Kay" },
  { text: "Do not wait to strike till the iron is hot; but make it hot by striking.", author: "William Butler Yeats" },
  { text: "It always seems impossible until it is done.", author: "Nelson Mandela" },
  { text: "Quality is not an act, it is a habit.", author: "Aristotle" },
  { text: "Small deeds done are better than great deeds planned.", author: "Peter Marshall" },
  { text: "What we think, we become.", author: "Buddha" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Make it work, make it right, make it fast.", author: "Kent Beck" },
];

const TRUTHS = [
  "What is a small habit you want to start this month?",
  "What song do you know all the words to?",
  "What is the last thing that made you laugh out loud?",
  "Which place would you visit again tomorrow if you could?",
  "What is a skill you would like to learn this year?",
  "What is your most-used emoji?",
  "What is a book or show you recommend to everyone?",
  "What is the best meal you have had recently?",
];

const DARES = [
  "Say the alphabet backwards in 20 seconds.",
  "Do your best impression of an animal for 10 seconds.",
  "Name five fruits in five seconds.",
  "Speak in rhymes for the next two turns.",
  "Do ten jumping jacks.",
  "Describe your day as a movie trailer.",
  "Sing the chorus of any song you like.",
  "Balance a book on your head for 15 seconds.",
];

const BABY_BOY = ["Aarav", "Vivaan", "Aditya", "Arjun", "Kabir", "Ishaan", "Rohan", "Dev", "Kunal", "Neel", "Rehan", "Yash"];
const BABY_GIRL = ["Ananya", "Diya", "Saanvi", "Meera", "Kavya", "Aditi", "Ira", "Myra", "Naina", "Riya", "Tara", "Zoya"];
const BABY_NEUTRAL = ["Arya", "Kiran", "Noel", "Rahi", "Sai", "Kris", "Avi", "Dev", "Rumi", "Noor"];
const BUSINESS_PREFIX = ["North", "Blue", "Bright", "Urban", "Green", "Swift", "Clear", "Prime", "Fresh", "Bold", "Nova", "Peak"];
const BUSINESS_SUFFIX = ["Labs", "Works", "Studio", "Traders", "Systems", "Collective", "Supply", "Digital", "Craft", "Ventures", "Solutions", "Hub"];
const USER_ADJ = ["silent", "swift", "cosmic", "clever", "lucky", "calm", "bright", "bold", "pixel", "nova", "sunny", "mellow"];
const USER_NOUN = ["fox", "tiger", "pilot", "coder", "nomad", "otter", "comet", "leaf", "spark", "panda", "hawk", "river"];
const PASSWORD_ADJ = ["Purple", "Silent", "Cosmic", "Lucky", "Fuzzy", "Brave", "Mellow", "Sunny", "Rapid", "Gentle", "Electric", "Velvet"];
const PASSWORD_NOUN = ["Falcon", "Panda", "Comet", "Maple", "Tiger", "Orbit", "Cactus", "Otter", "Rocket", "Willow", "Dragon", "Pebble"];

function makeRng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let state = seed >>> 0 || 1;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pick<T>(list: readonly T[], rng: () => number): T {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}

function shuffled<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ── Generators ──────────────────────────────────────────────────────────── */

export function generateHashtags(topic: string, count = 15, seed?: number): string {
  const clean = topic.trim().replace(/^#/, "").replace(/[^A-Za-z0-9 ]/g, "").trim();
  if (!clean) throw new Error("Enter a topic or keyword first.");
  const n = Math.round(count);
  if (!Number.isFinite(n) || n < 1 || n > 50) throw new Error("Choose between 1 and 50 hashtags.");
  const rng = makeRng(seed);
  const words = clean.split(/\s+/).map((w) => w.toLowerCase());
  const compact = words.join("");
  const title = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
  const suffixes = ["Life", "Daily", "Tips", "Ideas", "Community", "Lovers", "Today", "Goals", "Inspo", "Club", "2026", "India", "World", "Story", "Moments", "Guide", "Local", "Finds", "Mood", "Vibes"];
  const bases = [`#${compact}`, `#${compact}${pick(suffixes, rng)}`, `#${title}`, `#${title}${pick(suffixes, rng)}`];
  for (const word of words) {
    bases.push(`#${word}`, `#${word}${pick(suffixes, rng)}`, `#${pick(USER_ADJ, rng)}${word.charAt(0).toUpperCase() + word.slice(1)}`);
  }
  const unique: string[] = [];
  for (const tag of bases) {
    if (!unique.includes(tag) && tag.length > 1) unique.push(tag);
    if (unique.length >= n) break;
  }
  let i = 1;
  while (unique.length < n) {
    const candidate = `#${compact}${i}`;
    if (!unique.includes(candidate)) unique.push(candidate);
    i += 1;
  }
  return unique.slice(0, n).join(" ");
}

export function generateLottery(count: number, min = 1, max = 49, unique = true, seed?: number): number[] {
  const n = Math.round(count);
  if (!Number.isFinite(n) || n < 1 || n > 100) throw new Error("Choose between 1 and 100 numbers.");
  if (!Number.isInteger(min) || !Number.isInteger(max) || max <= min) throw new Error("Maximum must be greater than minimum.");
  if (unique && n > max - min + 1) throw new Error("Not enough unique numbers in this range.");
  const rng = makeRng(seed);
  if (!unique) return Array.from({ length: n }, () => min + Math.floor(rng() * (max - min + 1)));
  const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return shuffled(pool, rng).slice(0, n).sort((a, b) => a - b);
}

export function generateBabyNames(gender: "boy" | "girl" | "neutral" | "any", count = 10, seed?: number): string[] {
  const n = Math.round(count);
  if (!Number.isFinite(n) || n < 1 || n > 50) throw new Error("Choose between 1 and 50 names.");
  const rng = makeRng(seed);
  const pool = gender === "boy" ? BABY_BOY : gender === "girl" ? BABY_GIRL : gender === "neutral" ? BABY_NEUTRAL : [...BABY_BOY, ...BABY_GIRL, ...BABY_NEUTRAL];
  return shuffled(pool, rng).slice(0, Math.min(n, pool.length));
}

export function generateBusinessNames(industry: string, count = 12, seed?: number): string[] {
  const clean = industry.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "");
  if (!clean) throw new Error("Enter an industry or focus keyword.");
  const n = Math.round(count);
  if (!Number.isFinite(n) || n < 1 || n > 50) throw new Error("Choose between 1 and 50 names.");
  const rng = makeRng(seed);
  const industryTitle = clean.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
  const names = new Set<string>();
  const templates = [
    () => `${pick(BUSINESS_PREFIX, rng)} ${industryTitle}`,
    () => `${industryTitle} ${pick(BUSINESS_SUFFIX, rng)}`,
    () => `${pick(BUSINESS_PREFIX, rng)}${industryTitle}`,
    () => `The ${industryTitle} ${pick(BUSINESS_SUFFIX, rng)}`,
    () => `${industryTitle} & Co.`,
    () => `${pick(BUSINESS_PREFIX, rng)} ${pick(BUSINESS_SUFFIX, rng)}`,
  ];
  let tries = 0;
  while (names.size < n && tries < n * 20) {
    names.add(templates[Math.floor(rng() * templates.length)]());
    tries += 1;
  }
  let i = 1;
  while (names.size < n) { names.add(`${industryTitle} ${i}`); i += 1; }
  return [...names];
}

export function randomColor(seed?: number): { hex: string; rgb: string; hsl: string } {
  const rng = makeRng(seed);
  const hex = `#${Math.floor(rng() * 0xffffff).toString(16).padStart(6, "0")}`;
  const rgb = hexToRgb(hex)!;
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return {
    hex: hex.toUpperCase(),
    rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl: `hsl(${Math.round(hsl.h)}  ${Math.round(hsl.s)}%  ${Math.round(hsl.l)}%)`.replace(/\s+/g, " "),
  };
}

export function randomJoke(seed?: number): string {
  return pick(JOKES, makeRng(seed));
}

export function randomQuote(seed?: number): string {
  const q = pick(QUOTES, makeRng(seed));
  return `“${q.text}”\n— ${q.author}`;
}

export function randomTruthOrDare(kind: "truth" | "dare" | "random", seed?: number): { kind: "truth" | "dare"; prompt: string } {
  const rng = makeRng(seed);
  const actual = kind === "random" ? (rng() < 0.5 ? "truth" : "dare") : kind;
  return { kind: actual, prompt: pick(actual === "truth" ? TRUTHS : DARES, rng) };
}

export function randomFunPassword(words = 4, includeNumber = true, separator = "-", seed?: number): string {
  const count = Math.max(2, Math.min(8, Math.round(words)));
  const rng = makeRng(seed);
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const word = i % 2 === 0 ? pick(PASSWORD_ADJ, rng) : pick(PASSWORD_NOUN, rng);
    parts.push(word);
  }
  if (includeNumber) parts.push(String(10 + Math.floor(rng() * 90)));
  return parts.join(separator || "-").replace(/[^A-Za-z0-9_-]/g, "-");
}

export function generateUsernames(base: string, count = 12, seed?: number): string[] {
  const clean = base.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!clean) throw new Error("Enter a name or keyword to build usernames.");
  const n = Math.round(count);
  if (!Number.isFinite(n) || n < 1 || n > 50) throw new Error("Choose between 1 and 50 usernames.");
  const rng = makeRng(seed);
  const names = new Set<string>();
  const patterns = [
    () => `${clean}_${pick(USER_NOUN, rng)}`,
    () => `${pick(USER_ADJ, rng)}_${clean}`,
    () => `${clean}${10 + Math.floor(rng() * 990)}`,
    () => `the_${clean}_${pick(USER_NOUN, rng)}`,
    () => `${clean}.${pick(USER_NOUN, rng)}`,
    () => `${pick(USER_ADJ, rng)}${clean}${Math.floor(rng() * 99)}`,
    () => `${clean}_${pick(USER_ADJ, rng)}_${pick(USER_NOUN, rng)}`,
  ];
  let guard = 0;
  while (names.size < n && guard < n * 30) {
    names.add(patterns[Math.floor(rng() * patterns.length)]());
    guard += 1;
  }
  let i = 1;
  while (names.size < n) { names.add(`${clean}${i}`); i += 1; }
  return [...names];
}

/* ── Sudoku ──────────────────────────────────────────────────────────────── */

export function parseSudoku(input: string): number[] {
  const digits = input.replace(/[^0-9.]/g, "").replace(/\./g, "0");
  if (digits.length !== 81) throw new Error(`Enter exactly 81 cells (digits 1-9 or . for blanks); found ${digits.length}.`);
  const board = [...digits].map(Number);
  if (board.some((n) => n < 0 || n > 9)) throw new Error("Sudoku cells must be digits 1-9 or dots.");
  for (let i = 0; i < 81; i += 1) {
    const v = board[i];
    if (!v) continue;
    const row = Math.floor(i / 9);
    const col = i % 9;
    for (let k = 0; k < 9; k += 1) {
      if (k !== col && board[row * 9 + k] === v) throw new Error(`Duplicate ${v} in row ${row + 1}.`);
      if (k !== row && board[k * 9 + col] === v) throw new Error(`Duplicate ${v} in column ${col + 1}.`);
    }
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) {
      const idx = (br + r) * 9 + bc + c;
      if (idx !== i && board[idx] === v) throw new Error(`Duplicate ${v} in a 3x3 box.`);
    }
  }
  return board;
}

function sudokuCandidates(board: number[], index: number): number[] {
  const used = new Set<number>();
  const row = Math.floor(index / 9);
  const col = index % 9;
  for (let k = 0; k < 9; k += 1) {
    used.add(board[row * 9 + k]);
    used.add(board[k * 9 + col]);
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) used.add(board[(br + r) * 9 + bc + c]);
  const out: number[] = [];
  for (let n = 1; n <= 9; n += 1) if (!used.has(n)) out.push(n);
  return out;
}

function solveSudokuBoard(board: number[], rng?: () => number, randomize = false, limit = 1): number[] | null {
  const work = [...board];
  const solutions: number[][] = [];
  const search = (): void => {
    if (solutions.length >= limit) return;
    let best = -1;
    let bestCandidates: number[] | null = null;
    for (let i = 0; i < 81; i += 1) {
      if (work[i] !== 0) continue;
      const candidates = sudokuCandidates(work, i);
      if (candidates.length === 0) return;
      if (!bestCandidates || candidates.length < bestCandidates.length) {
        best = i;
        bestCandidates = candidates;
        if (candidates.length === 1) break;
      }
    }
    if (best === -1) {
      solutions.push([...work]);
      return;
    }
    const order = randomize && rng ? shuffled(bestCandidates!, rng) : bestCandidates!;
    for (const value of order) {
      work[best] = value;
      search();
      work[best] = 0;
      if (solutions.length >= limit) return;
    }
  };
  search();
  return solutions[0] ?? null;
}

export function formatSudokuBoard(board: number[], blank = "."): string {
  const lines: string[] = [];
  for (let r = 0; r < 9; r += 1) {
    const cells = board.slice(r * 9, r * 9 + 9).map((n) => (n === 0 ? blank : String(n)));
    lines.push(`${cells.slice(0, 3).join("")} ${cells.slice(3, 6).join("")} ${cells.slice(6).join("")}`);
  }
  return lines.join("\n");
}

export function solveSudoku(input: string): string {
  const board = parseSudoku(input);
  const solution = solveSudokuBoard(board);
  if (!solution) throw new Error("This Sudoku puzzle has no solution.");
  return formatSudokuBoard(solution);
}

export function generateSudoku(clues = 36, seed?: number): { puzzle: string; solution: string } {
  const count = Math.round(clues);
  if (!Number.isFinite(count) || count < 17 || count > 80) throw new Error("Choose between 17 and 80 clues.");
  const rng = makeRng(seed);
  const empty = Array<number>(81).fill(0);
  const solution = solveSudokuBoard(empty, rng, true)!;
  const puzzle = [...solution];
  const order = shuffled(Array.from({ length: 81 }, (_, i) => i), rng);
  let remaining = 81;
  for (const index of order) {
    if (remaining <= count) break;
    const backup = puzzle[index];
    puzzle[index] = 0;
    // Only remove if the puzzle still has a unique solution.
    const boardCopy = [...puzzle];
    let solutions = 0;
    const countSolutions = (): void => {
      if (solutions >= 2) return;
      let best = -1;
      let bestCandidates: number[] | null = null;
      for (let i = 0; i < 81; i += 1) {
        if (boardCopy[i] !== 0) continue;
        const candidates = sudokuCandidates(boardCopy, i);
        if (candidates.length === 0) return;
        if (!bestCandidates || candidates.length < bestCandidates.length) {
          best = i;
          bestCandidates = candidates;
          if (candidates.length === 1) break;
        }
      }
      if (best === -1) { solutions += 1; return; }
      for (const v of bestCandidates!) {
        boardCopy[best] = v;
        countSolutions();
        boardCopy[best] = 0;
        if (solutions >= 2) return;
      }
    };
    countSolutions();
    if (solutions !== 1) puzzle[index] = backup;
    else remaining -= 1;
  }
  return { puzzle: formatSudokuBoard(puzzle), solution: formatSudokuBoard(solution) };
}

/* ── Word search / crossword ─────────────────────────────────────────────── */

export function generateWordSearch(wordsInput: string, sizeInput = 12, seed?: number): { grid: string[][]; words: string[]; placements: { word: string; row: number; col: number; dx: number; dy: number }[] } {
  const words = Array.from(new Set(wordsInput.split(/[\s,;\n]+/).map((w) => w.trim().toUpperCase().replace(/[^A-Z]/g, "")).filter((w) => w.length >= 2)));
  if (words.length === 0) throw new Error("Add at least one word with two or more letters.");
  const maxLen = Math.max(...words.map((w) => w.length));
  const size = Math.max(Number(sizeInput) || 12, maxLen, 6);
  if (size > 30) throw new Error("Grid size must be 30 or smaller.");
  const rng = makeRng(seed);
  const grid: (string | null)[][] = Array.from({ length: size }, () => Array<string | null>(size).fill(null));
  const placements: { word: string; row: number; col: number; dx: number; dy: number }[] = [];
  const directions = [[1, 0], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, -1], [-1, 0]];
  for (const word of shuffled(words, rng)) {
    let placed = false;
    for (let attempt = 0; attempt < 300 && !placed; attempt += 1) {
      const [dx, dy] = directions[Math.floor(rng() * directions.length)];
      const row = Math.floor(rng() * size);
      const col = Math.floor(rng() * size);
      const endR = row + dy * (word.length - 1);
      const endC = col + dx * (word.length - 1);
      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
      let ok = true;
      for (let i = 0; i < word.length; i += 1) {
        const cell = grid[row + dy * i][col + dx * i];
        if (cell !== null && cell !== word[i]) { ok = false; break; }
      }
      if (!ok) continue;
      for (let i = 0; i < word.length; i += 1) grid[row + dy * i][col + dx * i] = word[i];
      placements.push({ word, row, col, dx, dy });
      placed = true;
    }
  }
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const filled = grid.map((row) => row.map((cell) => cell ?? alphabet[Math.floor(rng() * 26)]));
  return { grid: filled, words: placements.map((p) => p.word), placements };
}

export interface CrosswordResult {
  grid: string[][];
  clues: { number: number; word: string; clue: string; direction: "across" | "down" }[];
  unplaced: string[];
}

export function generateCrossword(input: string, size = 13): CrosswordResult {
  const entries = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [wordRaw, ...clueParts] = line.split(/[,|:-]\s*/);
      return { word: (wordRaw ?? "").toUpperCase().replace(/[^A-Z]/g, ""), clue: clueParts.join(", ") || "Clue not provided" };
    })
    .filter((e) => e.word.length >= 2);
  if (entries.length === 0) throw new Error("Add at least one line like: WORD, clue text");
  const n = Math.max(5, Math.min(25, Math.round(size)));
  const grid: (string | null)[][] = Array.from({ length: n }, () => Array<string | null>(n).fill(null));
  const placed: { word: string; clue: string; row: number; col: number; direction: "across" | "down" }[] = [];
  const unplaced: string[] = [];
  const fits = (word: string, r: number, c: number, dir: "across" | "down"): boolean => {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    if (r < 0 || c < 0 || r + dr * (word.length - 1) >= n || c + dc * (word.length - 1) >= n) return false;
    let intersections = 0;
    for (let i = 0; i < word.length; i += 1) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const cell = grid[rr][cc];
      if (cell && cell !== word[i]) return false;
      if (cell === word[i]) intersections += 1;
      else {
        const before = dir === "across" ? grid[rr][cc - 1] : grid[rr - 1]?.[cc];
        const after = dir === "across" ? grid[rr][cc + 1] : grid[rr + 1]?.[cc];
        if (before || after) return false;
      }
    }
    if (placed.length > 0 && intersections === 0) return false;
    return true;
  };
  const write = (word: string, r: number, c: number, dir: "across" | "down") => {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;
    for (let i = 0; i < word.length; i += 1) grid[r + dr * i][c + dc * i] = word[i];
  };
  for (const entry of entries) {
    if (placed.length === 0) {
      if (entry.word.length > n) { unplaced.push(entry.word); continue; }
      const r = Math.floor(n / 2);
      const c = Math.floor((n - entry.word.length) / 2);
      write(entry.word, r, c, "across");
      placed.push({ ...entry, row: r, col: c, direction: "across" });
      continue;
    }
    let didPlace = false;
    for (const existing of placed) {
      for (let i = 0; i < existing.word.length && !didPlace; i += 1) {
        const letter = existing.word[i];
        for (let j = 0; j < entry.word.length && !didPlace; j += 1) {
          if (entry.word[j] !== letter) continue;
          const er = existing.row + (existing.direction === "down" ? i : 0);
          const ec = existing.col + (existing.direction === "across" ? i : 0);
          const dir: "across" | "down" = existing.direction === "across" ? "down" : "across";
          const r = er - (dir === "down" ? j : 0);
          const c = ec - (dir === "across" ? j : 0);
          if (fits(entry.word, r, c, dir)) {
            write(entry.word, r, c, dir);
            placed.push({ ...entry, row: r, col: c, direction: dir });
            didPlace = true;
          }
        }
      }
    }
    if (!didPlace) unplaced.push(entry.word);
  }
  // Number cells that start a word.
  const numbering = new Map<string, number>();
  let next = 1;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!grid[r][c]) continue;
      const startsAcross = !!grid[r][c] && (c === 0 || !grid[r][c - 1]) && !!grid[r][c + 1];
      const startsDown = !!grid[r][c] && (r === 0 || !grid[r - 1][c]) && !!grid[r + 1]?.[c];
      if (startsAcross || startsDown) numbering.set(`${r},${c}`, next++);
    }
  }
  const clues = placed
    .map((p) => ({ number: numbering.get(`${p.row},${p.col}`) ?? 0, word: p.word, clue: p.clue, direction: p.direction }))
    .sort((a, b) => a.number - b.number || (a.direction === "across" ? -1 : 1));
  return {
    grid: grid.map((row) => row.map((cell) => cell ?? " ")),
    clues,
    unplaced,
  };
}

export function formatCrossword(result: CrosswordResult): string {
  const grid = result.grid
    .map((row) => row.map((cell) => (cell === " " ? "·" : cell)).join(" "))
    .join("\n");
  const across = result.clues.filter((c) => c.direction === "across").map((c) => `${c.number}. ${c.clue} (${c.word.length})`).join("\n");
  const down = result.clues.filter((c) => c.direction === "down").map((c) => `${c.number}. ${c.clue} (${c.word.length})`).join("\n");
  return `${grid}\n\nAcross\n${across || "—"}\n\nDown\n${down || "—"}${result.unplaced.length ? `\n\nUnplaced: ${result.unplaced.join(", ")}` : ""}`;
}

/* ── Tic-tac-toe / score helpers ─────────────────────────────────────────── */

export function ticTacToeWinner(board: ("X" | "O" | null)[]): "X" | "O" | "draw" | null {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a, b, c] of lines) if (board[a] && board[a] === board[b] && board[b] === board[c]) return board[a];
  return board.every(Boolean) ? "draw" : null;
}

/* ── Design helpers ──────────────────────────────────────────────────────── */

export function generateBlobPath(seed = 7, points = 6, jitter = 0.18): { path: string; clipPath: string; svg: string } {
  const count = Math.max(4, Math.min(12, Math.round(points)));
  const amount = Math.max(0, Math.min(0.35, jitter));
  const rng = makeRng(seed);
  const coords: [number, number][] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const radius = 40 * (1 - amount + rng() * amount * 2);
    coords.push([50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius]);
  }
  // Smooth closed Catmull-Rom-like cubic path.
  const toPath = (close: boolean) => {
    const fmt = (n: number) => n.toFixed(1).replace(/\.0$/, "");
    const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = mid(coords[coords.length - 1], coords[0]);
    let d = `M${fmt(start[0])} ${fmt(start[1])}`;
    for (let i = 0; i < count; i += 1) {
      const current = coords[i];
      const next = coords[(i + 1) % count];
      const end = mid(current, next);
      d += ` Q${fmt(current[0])} ${fmt(current[1])} ${fmt(end[0])} ${fmt(end[1])}`;
    }
    if (close) d += " Z";
    return d;
  };
  const path = toPath(true);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${path}" fill="currentColor"/></svg>`;
  return { path, clipPath: `clip-path: path("${path}");`, svg };
}

export function generateColorTints(hexInput: string, steps = 10): { step: number; hex: string }[] {
  const rgb = hexToRgb(hexInput);
  if (!rgb) throw new Error("Enter a valid hex colour, such as #2563eb.");
  const count = Math.max(2, Math.min(20, Math.round(steps)));
  const out: { step: number; hex: string }[] = [];
  for (let i = 1; i <= count; i += 1) {
    const ratio = i / (count + 1);
    const mix = (channel: number) => Math.round(channel + (255 - channel) * ratio);
    const hex = `#${[mix(rgb.r), mix(rgb.g), mix(rgb.b)].map((n) => n.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
    out.push({ step: Math.round(ratio * 100), hex });
  }
  return out;
}

export function checkPaletteColourBlindness(hexInput: string, type: "protanopia" | "deuteranopia" | "tritanopia" | "achromatopsia"): string {
  const rgb = hexToRgb(hexInput);
  if (!rgb) throw new Error("Enter a valid hex colour.");
  return simulateColorVision(hexInput, type).toUpperCase();
}

export type PatternKind = "dots" | "stripes" | "grid" | "checks" | "diagonal" | "zigzag";

export function generateCssPattern(kind: PatternKind, foreground: string, background: string, size = 24): string {
  if (!hexToRgb(foreground) || !hexToRgb(background)) throw new Error("Use valid hex colours for foreground and background.");
  const s = Math.max(4, Math.min(200, Math.round(size)));
  const half = Math.round(s / 2);
  let backgroundImage: string;
  let backgroundSize: string;
  switch (kind) {
    case "dots":
      backgroundImage = `radial-gradient(${foreground} 1.5px, transparent 1.5px)`;
      backgroundSize = `${s}px ${s}px`;
      break;
    case "stripes":
      backgroundImage = `repeating-linear-gradient(45deg, ${foreground} 0, ${foreground} ${Math.max(1, Math.round(s / 4))}px, ${background} ${Math.max(1, Math.round(s / 4))}px, ${background} ${s}px)`;
      backgroundSize = "auto";
      break;
    case "grid":
      backgroundImage = `linear-gradient(${foreground} 1px, transparent 1px), linear-gradient(90deg, ${foreground} 1px, transparent 1px)`;
      backgroundSize = `${s}px ${s}px`;
      break;
    case "checks":
      backgroundImage = `linear-gradient(45deg, ${foreground} 25%, transparent 25%, transparent 75%, ${foreground} 75%), linear-gradient(45deg, ${foreground} 25%, transparent 25%, transparent 75%, ${foreground} 75%)`;
      backgroundSize = `${s}px ${s}px`;
      break;
    case "diagonal":
      backgroundImage = `repeating-linear-gradient(-45deg, ${foreground} 0, ${foreground} 2px, transparent 2px, transparent ${half}px)`;
      backgroundSize = "auto";
      break;
    default:
      backgroundImage = `repeating-linear-gradient(135deg, ${foreground} 0 2px, transparent 2px ${half / 2}px), repeating-linear-gradient(45deg, ${foreground} 0 2px, transparent 2px ${half / 2}px)`;
      backgroundSize = `${s}px ${s}px`;
  }
  return `.pattern {\n  background-color: ${background};\n  background-image: ${backgroundImage};\n${backgroundSize === "auto" ? "" : `  background-size: ${backgroundSize};\n`}}`;
}

export function generateDeviceFrame(device: "phone" | "tablet" | "laptop" | "browser", color: string): string {
  if (!hexToRgb(color)) throw new Error("Choose a valid frame colour.");
  const dims = device === "phone" ? { w: 320, h: 640, radius: 44, pad: 12 }
    : device === "tablet" ? { w: 640, h: 820, radius: 32, pad: 18 }
    : device === "laptop" ? { w: 960, h: 600, radius: 20, pad: 14 }
    : { w: 960, h: 620, radius: 12, pad: 0 };
  const frameClass = `device-frame device-frame-${device}`;
  return `<div class="${frameClass}">\n  <div class="device-screen">\n    <!-- Replace with your screenshot or embed -->\n    <div class="device-placeholder">${device.charAt(0).toUpperCase() + device.slice(1)} preview</div>\n  </div>\n</div>\n<style>\n.${frameClass} {\n  width: ${dims.w}px;\n  max-width: 100%;\n  padding: ${dims.pad}px;\n  border-radius: ${dims.radius}px;\n  background: ${color};\n  box-shadow: 0 24px 60px rgb(15 23 42 / 0.28);\n}\n.${frameClass} .device-screen {\n  aspect-ratio: ${dims.w} / ${dims.h};\n  border-radius: ${Math.max(8, dims.radius - dims.pad)}px;\n  overflow: hidden;\n  background: #f8fafc;\n}\n.${frameClass} .device-placeholder {\n  display: grid;\n  place-items: center;\n  height: 100%;\n  color: #475569;\n  font: 600 16px/1.4 system-ui, sans-serif;\n}\n</style>`;
}
