/* Phase 34 engine — security generators, education helpers and health calculators. */

const round = (value: number, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

function assertPositive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be greater than zero.`);
  return value;
}

/* ── Security helpers ──────────────────────────────────────────────────── */

export async function sha1HexText(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomInt(max: number): number {
  if (max <= 0) throw new Error("Random range must be positive.");
  const array = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  for (;;) {
    crypto.getRandomValues(array);
    if (array[0] < limit) return array[0] % max;
  }
}

function randomPick<T>(items: T[]): T {
  return items[randomInt(items.length)];
}

export function generateUsernames(input: { base: string; includeYear: boolean; includeNumbers: boolean; count: number }): string[] {
  const clean = input.base.toLowerCase().replace(/[^a-z0-9._-]/g, "").trim();
  if (clean.length < 2) throw new Error("Enter at least two letters or numbers for the name.");
  const count = Math.min(30, Math.max(1, Math.floor(input.count || 10)));
  const prefixes = ["", "the", "real", "its", "hey"];
  const suffixes = ["", "hq", "official", "online", "daily", "hub", "lab", "tv"];
  const separators = ["", "_", ".", "-"];
  const out = new Set<string>();
  let guard = 0;
  while (out.size < count && guard < 1000) {
    guard += 1;
    const prefix = randomPick(prefixes);
    const suffix = randomPick(suffixes);
    const sep = separators[randomInt(separators.length)];
    let name = `${prefix}${prefix ? sep : ""}${clean}${suffix ? sep : ""}${suffix}`;
    if (input.includeYear) {
      const year = 1975 + randomInt(51);
      name += `${randomPick(["_", ".", "-"])}${year}`;
    }
    if (input.includeNumbers) {
      name += String(10 + randomInt(990));
    }
    name = name.replace(/^[._-]+/, "").replace(/[._-]+$/, "");
    if (name.length >= 3 && name.length <= 30) out.add(name);
  }
  return [...out];
}

export function generateWifiPassword(options: { length: number; symbols: boolean; ambiguous: boolean }): string {
  const length = Math.min(64, Math.max(8, Math.floor(options.length || 16)));
  let letters = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  let digits = "23456789";
  const symbols = options.symbols ? "!@#$%^&*-_=+" : "";
  if (!options.ambiguous) {
    letters = letters.replace(/[Il1O0]/g, "");
    digits = digits.replace(/[01]/g, "");
  }
  const alphabet = letters + digits + symbols;
  const required = [randomPick(letters.split("")), randomPick(digits.split("")), ...(options.symbols ? [randomPick(symbols.split(""))] : [])];
  const chars = [...required];
  while (chars.length < length) chars.push(alphabet[randomInt(alphabet.length)]);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function generateBackupCodes(options: { count: number; length: number; groups: number }): string[] {
  const count = Math.min(50, Math.max(4, Math.floor(options.count || 10)));
  const length = Math.min(24, Math.max(6, Math.floor(options.length || 10)));
  const groups = Math.min(5, Math.max(1, Math.floor(options.groups || 2)));
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codes = new Set<string>();
  while (codes.size < count) {
    const raw = Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
    const groupSize = Math.ceil(length / groups);
    const grouped = raw.match(new RegExp(`.{1,${groupSize}}`, "g"))?.join("-") ?? raw;
    codes.add(grouped);
  }
  return [...codes];
}

/* ── Chemistry ─────────────────────────────────────────────────────────── */

export interface ElementInfo {
  number: number;
  symbol: string;
  name: string;
  mass: number;
  category: string;
}

export const PERIODIC_TABLE: ElementInfo[] = [
  { number: 1, symbol: "H", name: "Hydrogen", mass: 1.008, category: "Reactive nonmetal" },
  { number: 2, symbol: "He", name: "Helium", mass: 4.0026, category: "Noble gas" },
  { number: 3, symbol: "Li", name: "Lithium", mass: 6.94, category: "Alkali metal" },
  { number: 4, symbol: "Be", name: "Beryllium", mass: 9.0122, category: "Alkaline earth metal" },
  { number: 5, symbol: "B", name: "Boron", mass: 10.81, category: "Metalloid" },
  { number: 6, symbol: "C", name: "Carbon", mass: 12.011, category: "Reactive nonmetal" },
  { number: 7, symbol: "N", name: "Nitrogen", mass: 14.007, category: "Reactive nonmetal" },
  { number: 8, symbol: "O", name: "Oxygen", mass: 15.999, category: "Reactive nonmetal" },
  { number: 9, symbol: "F", name: "Fluorine", mass: 18.998, category: "Halogen" },
  { number: 10, symbol: "Ne", name: "Neon", mass: 20.18, category: "Noble gas" },
  { number: 11, symbol: "Na", name: "Sodium", mass: 22.99, category: "Alkali metal" },
  { number: 12, symbol: "Mg", name: "Magnesium", mass: 24.305, category: "Alkaline earth metal" },
  { number: 13, symbol: "Al", name: "Aluminium", mass: 26.982, category: "Post-transition metal" },
  { number: 14, symbol: "Si", name: "Silicon", mass: 28.085, category: "Metalloid" },
  { number: 15, symbol: "P", name: "Phosphorus", mass: 30.974, category: "Reactive nonmetal" },
  { number: 16, symbol: "S", name: "Sulfur", mass: 32.06, category: "Reactive nonmetal" },
  { number: 17, symbol: "Cl", name: "Chlorine", mass: 35.45, category: "Halogen" },
  { number: 18, symbol: "Ar", name: "Argon", mass: 39.948, category: "Noble gas" },
  { number: 19, symbol: "K", name: "Potassium", mass: 39.098, category: "Alkali metal" },
  { number: 20, symbol: "Ca", name: "Calcium", mass: 40.078, category: "Alkaline earth metal" },
  { number: 21, symbol: "Sc", name: "Scandium", mass: 44.956, category: "Transition metal" },
  { number: 22, symbol: "Ti", name: "Titanium", mass: 47.867, category: "Transition metal" },
  { number: 23, symbol: "V", name: "Vanadium", mass: 50.942, category: "Transition metal" },
  { number: 24, symbol: "Cr", name: "Chromium", mass: 51.996, category: "Transition metal" },
  { number: 25, symbol: "Mn", name: "Manganese", mass: 54.938, category: "Transition metal" },
  { number: 26, symbol: "Fe", name: "Iron", mass: 55.845, category: "Transition metal" },
  { number: 27, symbol: "Co", name: "Cobalt", mass: 58.933, category: "Transition metal" },
  { number: 28, symbol: "Ni", name: "Nickel", mass: 58.693, category: "Transition metal" },
  { number: 29, symbol: "Cu", name: "Copper", mass: 63.546, category: "Transition metal" },
  { number: 30, symbol: "Zn", name: "Zinc", mass: 65.38, category: "Transition metal" },
  { number: 31, symbol: "Ga", name: "Gallium", mass: 69.723, category: "Post-transition metal" },
  { number: 32, symbol: "Ge", name: "Germanium", mass: 72.63, category: "Metalloid" },
  { number: 33, symbol: "As", name: "Arsenic", mass: 74.922, category: "Metalloid" },
  { number: 34, symbol: "Se", name: "Selenium", mass: 78.971, category: "Reactive nonmetal" },
  { number: 35, symbol: "Br", name: "Bromine", mass: 79.904, category: "Halogen" },
  { number: 36, symbol: "Kr", name: "Krypton", mass: 83.798, category: "Noble gas" },
  { number: 37, symbol: "Rb", name: "Rubidium", mass: 85.468, category: "Alkali metal" },
  { number: 38, symbol: "Sr", name: "Strontium", mass: 87.62, category: "Alkaline earth metal" },
  { number: 39, symbol: "Y", name: "Yttrium", mass: 88.906, category: "Transition metal" },
  { number: 40, symbol: "Zr", name: "Zirconium", mass: 91.224, category: "Transition metal" },
  { number: 41, symbol: "Nb", name: "Niobium", mass: 92.906, category: "Transition metal" },
  { number: 42, symbol: "Mo", name: "Molybdenum", mass: 95.95, category: "Transition metal" },
  { number: 43, symbol: "Tc", name: "Technetium", mass: 98, category: "Transition metal" },
  { number: 44, symbol: "Ru", name: "Ruthenium", mass: 101.07, category: "Transition metal" },
  { number: 45, symbol: "Rh", name: "Rhodium", mass: 102.91, category: "Transition metal" },
  { number: 46, symbol: "Pd", name: "Palladium", mass: 106.42, category: "Transition metal" },
  { number: 47, symbol: "Ag", name: "Silver", mass: 107.87, category: "Transition metal" },
  { number: 48, symbol: "Cd", name: "Cadmium", mass: 112.41, category: "Transition metal" },
  { number: 49, symbol: "In", name: "Indium", mass: 114.82, category: "Post-transition metal" },
  { number: 50, symbol: "Sn", name: "Tin", mass: 118.71, category: "Post-transition metal" },
  { number: 51, symbol: "Sb", name: "Antimony", mass: 121.76, category: "Metalloid" },
  { number: 52, symbol: "Te", name: "Tellurium", mass: 127.6, category: "Metalloid" },
  { number: 53, symbol: "I", name: "Iodine", mass: 126.9, category: "Halogen" },
  { number: 54, symbol: "Xe", name: "Xenon", mass: 131.29, category: "Noble gas" },
  { number: 55, symbol: "Cs", name: "Caesium", mass: 132.91, category: "Alkali metal" },
  { number: 56, symbol: "Ba", name: "Barium", mass: 137.33, category: "Alkaline earth metal" },
  { number: 57, symbol: "La", name: "Lanthanum", mass: 138.91, category: "Lanthanide" },
  { number: 58, symbol: "Ce", name: "Cerium", mass: 140.12, category: "Lanthanide" },
  { number: 59, symbol: "Pr", name: "Praseodymium", mass: 140.91, category: "Lanthanide" },
  { number: 60, symbol: "Nd", name: "Neodymium", mass: 144.24, category: "Lanthanide" },
  { number: 61, symbol: "Pm", name: "Promethium", mass: 145, category: "Lanthanide" },
  { number: 62, symbol: "Sm", name: "Samarium", mass: 150.36, category: "Lanthanide" },
  { number: 63, symbol: "Eu", name: "Europium", mass: 151.96, category: "Lanthanide" },
  { number: 64, symbol: "Gd", name: "Gadolinium", mass: 157.25, category: "Lanthanide" },
  { number: 65, symbol: "Tb", name: "Terbium", mass: 158.93, category: "Lanthanide" },
  { number: 66, symbol: "Dy", name: "Dysprosium", mass: 162.5, category: "Lanthanide" },
  { number: 67, symbol: "Ho", name: "Holmium", mass: 164.93, category: "Lanthanide" },
  { number: 68, symbol: "Er", name: "Erbium", mass: 167.26, category: "Lanthanide" },
  { number: 69, symbol: "Tm", name: "Thulium", mass: 168.93, category: "Lanthanide" },
  { number: 70, symbol: "Yb", name: "Ytterbium", mass: 173.05, category: "Lanthanide" },
  { number: 71, symbol: "Lu", name: "Lutetium", mass: 174.97, category: "Lanthanide" },
  { number: 72, symbol: "Hf", name: "Hafnium", mass: 178.49, category: "Transition metal" },
  { number: 73, symbol: "Ta", name: "Tantalum", mass: 180.95, category: "Transition metal" },
  { number: 74, symbol: "W", name: "Tungsten", mass: 183.84, category: "Transition metal" },
  { number: 75, symbol: "Re", name: "Rhenium", mass: 186.21, category: "Transition metal" },
  { number: 76, symbol: "Os", name: "Osmium", mass: 190.23, category: "Transition metal" },
  { number: 77, symbol: "Ir", name: "Iridium", mass: 192.22, category: "Transition metal" },
  { number: 78, symbol: "Pt", name: "Platinum", mass: 195.08, category: "Transition metal" },
  { number: 79, symbol: "Au", name: "Gold", mass: 196.97, category: "Transition metal" },
  { number: 80, symbol: "Hg", name: "Mercury", mass: 200.59, category: "Transition metal" },
  { number: 81, symbol: "Tl", name: "Thallium", mass: 204.38, category: "Post-transition metal" },
  { number: 82, symbol: "Pb", name: "Lead", mass: 207.2, category: "Post-transition metal" },
  { number: 83, symbol: "Bi", name: "Bismuth", mass: 208.98, category: "Post-transition metal" },
  { number: 84, symbol: "Po", name: "Polonium", mass: 209, category: "Post-transition metal" },
  { number: 85, symbol: "At", name: "Astatine", mass: 210, category: "Halogen" },
  { number: 86, symbol: "Rn", name: "Radon", mass: 222, category: "Noble gas" },
  { number: 87, symbol: "Fr", name: "Francium", mass: 223, category: "Alkali metal" },
  { number: 88, symbol: "Ra", name: "Radium", mass: 226, category: "Alkaline earth metal" },
  { number: 89, symbol: "Ac", name: "Actinium", mass: 227, category: "Actinide" },
  { number: 90, symbol: "Th", name: "Thorium", mass: 232.04, category: "Actinide" },
  { number: 91, symbol: "Pa", name: "Protactinium", mass: 231.04, category: "Actinide" },
  { number: 92, symbol: "U", name: "Uranium", mass: 238.03, category: "Actinide" },
  { number: 93, symbol: "Np", name: "Neptunium", mass: 237, category: "Actinide" },
  { number: 94, symbol: "Pu", name: "Plutonium", mass: 244, category: "Actinide" },
  { number: 95, symbol: "Am", name: "Americium", mass: 243, category: "Actinide" },
  { number: 96, symbol: "Cm", name: "Curium", mass: 247, category: "Actinide" },
  { number: 97, symbol: "Bk", name: "Berkelium", mass: 247, category: "Actinide" },
  { number: 98, symbol: "Cf", name: "Californium", mass: 251, category: "Actinide" },
  { number: 99, symbol: "Es", name: "Einsteinium", mass: 252, category: "Actinide" },
  { number: 100, symbol: "Fm", name: "Fermium", mass: 257, category: "Actinide" },
  { number: 101, symbol: "Md", name: "Mendelevium", mass: 258, category: "Actinide" },
  { number: 102, symbol: "No", name: "Nobelium", mass: 259, category: "Actinide" },
  { number: 103, symbol: "Lr", name: "Lawrencium", mass: 266, category: "Actinide" },
  { number: 104, symbol: "Rf", name: "Rutherfordium", mass: 267, category: "Transition metal" },
  { number: 105, symbol: "Db", name: "Dubnium", mass: 268, category: "Transition metal" },
  { number: 106, symbol: "Sg", name: "Seaborgium", mass: 269, category: "Transition metal" },
  { number: 107, symbol: "Bh", name: "Bohrium", mass: 270, category: "Transition metal" },
  { number: 108, symbol: "Hs", name: "Hassium", mass: 277, category: "Transition metal" },
  { number: 109, symbol: "Mt", name: "Meitnerium", mass: 278, category: "Transition metal" },
  { number: 110, symbol: "Ds", name: "Darmstadtium", mass: 281, category: "Transition metal" },
  { number: 111, symbol: "Rg", name: "Roentgenium", mass: 282, category: "Transition metal" },
  { number: 112, symbol: "Cn", name: "Copernicium", mass: 285, category: "Transition metal" },
  { number: 113, symbol: "Nh", name: "Nihonium", mass: 286, category: "Post-transition metal" },
  { number: 114, symbol: "Fl", name: "Flerovium", mass: 289, category: "Post-transition metal" },
  { number: 115, symbol: "Mc", name: "Moscovium", mass: 290, category: "Post-transition metal" },
  { number: 116, symbol: "Lv", name: "Livermorium", mass: 293, category: "Post-transition metal" },
  { number: 117, symbol: "Ts", name: "Tennessine", mass: 294, category: "Halogen" },
  { number: 118, symbol: "Og", name: "Oganesson", mass: 294, category: "Noble gas" },
];

const elementBySymbol = new Map(PERIODIC_TABLE.map((element) => [element.symbol, element]));

export function searchElements(query: string): ElementInfo[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return PERIODIC_TABLE;
  return PERIODIC_TABLE.filter(
    (element) =>
      element.symbol.toLowerCase() === clean ||
      element.symbol.toLowerCase().includes(clean) ||
      element.name.toLowerCase().includes(clean) ||
      String(element.number) === clean
  );
}

export function parseFormulaCounts(formula: string): Record<string, number> {
  const input = formula.replace(/\s+/g, "");
  if (!input) throw new Error("Enter a chemical formula.");
  let index = 0;
  function parseGroup(): Record<string, number> {
    const counts: Record<string, number> = {};
    while (index < input.length) {
      const ch = input[index];
      if (ch === "(" || ch === "[") {
        const close = ch === "(" ? ")" : "]";
        index += 1;
        const inner = parseGroup();
        if (input[index] !== close) throw new Error(`Missing closing ${close} in formula.`);
        index += 1;
        let digits = "";
        while (index < input.length && /\d/.test(input[index])) digits += input[index++];
        const mult = digits ? Number(digits) : 1;
        for (const [symbol, count] of Object.entries(inner)) counts[symbol] = (counts[symbol] ?? 0) + count * mult;
        continue;
      }
      if (ch === ")" || ch === "]") break;
      if (/[A-Z]/.test(ch)) {
        let symbol = ch;
        index += 1;
        if (index < input.length && /[a-z]/.test(input[index])) symbol += input[index++];
        if (!elementBySymbol.has(symbol)) throw new Error(`Unknown element symbol: ${symbol}`);
        let digits = "";
        while (index < input.length && /\d/.test(input[index])) digits += input[index++];
        const count = digits ? Number(digits) : 1;
        if (!Number.isFinite(count) || count <= 0) throw new Error("Element count must be positive.");
        counts[symbol] = (counts[symbol] ?? 0) + count;
        continue;
      }
      throw new Error(`Unexpected character "${ch}" in formula. Use element symbols such as H2O or Ca(OH)2.`);
    }
    return counts;
  }
  const result = parseGroup();
  if (index !== input.length) throw new Error("Could not parse the whole formula.");
  return result;
}

export function calculateMolarMass(formula: string) {
  const counts = parseFormulaCounts(formula);
  const parts = Object.entries(counts).map(([symbol, count]) => {
    const element = elementBySymbol.get(symbol);
    if (!element) throw new Error(`Unknown element symbol: ${symbol}`);
    return { symbol, name: element.name, count, mass: element.mass, subtotal: element.mass * count };
  });
  const total = parts.reduce((sum, part) => sum + part.subtotal, 0);
  return { formula, parts, totalMass: round(total, 4) };
}

function splitEquationSide(side: string): string[] {
  return side.split("+").map((part) => part.trim()).filter(Boolean);
}

export function balanceChemicalEquation(equation: string): { coefficients: number[]; formatted: string; left: string[]; right: string[] } {
  const normalized = equation.replace(/->|→|=|⇌/g, "=");
  const sides = normalized.split("=");
  if (sides.length !== 2) throw new Error("Use one = or -> between reactants and products.");
  const left = splitEquationSide(sides[0]);
  const right = splitEquationSide(sides[1]);
  if (left.length === 0 || right.length === 0) throw new Error("Add at least one compound on each side.");
  const compounds = [...left, ...right];
  if (compounds.length > 10) throw new Error("Keep the equation to 10 compounds or fewer.");
  const parsed = compounds.map((compound) => parseFormulaCounts(compound));
  const elements = [...new Set(parsed.flatMap((counts) => Object.keys(counts)))];
  const n = compounds.length;
  const m = elements.length;
  const matrix: number[][] = Array.from({ length: m }, () => Array(n + 1).fill(0));
  parsed.forEach((counts, col) => {
    const sign = col < left.length ? 1 : -1;
    elements.forEach((element, row) => {
      matrix[row][col] = sign * (counts[element] ?? 0);
    });
  });
  // Gauss-Jordan elimination on the n columns (last column is not augmented; homogeneous system).
  let pivotRow = 0;
  const pivotCols: number[] = [];
  for (let col = 0; col < n && pivotRow < m; col += 1) {
    let best = pivotRow;
    for (let row = pivotRow; row < m; row += 1) {
      if (Math.abs(matrix[row][col]) > Math.abs(matrix[best][col])) best = row;
    }
    if (Math.abs(matrix[best][col]) < 1e-10) continue;
    [matrix[pivotRow], matrix[best]] = [matrix[best], matrix[pivotRow]];
    const pivot = matrix[pivotRow][col];
    for (let c = col; c < n; c += 1) matrix[pivotRow][c] /= pivot;
    for (let row = 0; row < m; row += 1) {
      if (row === pivotRow) continue;
      const factor = matrix[row][col];
      if (Math.abs(factor) < 1e-12) continue;
      for (let c = col; c < n; c += 1) matrix[row][c] -= factor * matrix[pivotRow][c];
    }
    pivotCols.push(col);
    pivotRow += 1;
  }
  const freeCols = Array.from({ length: n }, (_, index) => index).filter((col) => !pivotCols.includes(col));
  if (freeCols.length !== 1) throw new Error("This equation could not be uniquely balanced. Check the formulas.");
  const free = freeCols[0];
  const solution = Array(n).fill(0);
  solution[free] = 1;
  for (let r = pivotCols.length - 1; r >= 0; r -= 1) {
    const col = pivotCols[r];
    let sum = 0;
    for (let c = col + 1; c < n; c += 1) sum += matrix[r][c] * solution[c];
    solution[col] = -sum;
  }
  const sign = solution[0] < 0 ? -1 : 1;
  const positiveSolution = solution.map((value) => value * sign);
  if (positiveSolution.some((value) => value < -1e-8)) throw new Error("Could not find positive coefficients. Check the reaction.");
  // Convert decimals to integers using a common denominator via continued fractions.
  const maxDen = 1000;
  const fractions = positiveSolution.map((value) => {
    let bestNum = Math.round(value);
    let bestDen = 1;
    let bestError = Math.abs(value - bestNum);
    for (let den = 1; den <= maxDen; den += 1) {
      const num = Math.round(value * den);
      const error = Math.abs(value - num / den);
      if (error < bestError - 1e-12) {
        bestNum = num;
        bestDen = den;
        bestError = error;
      }
    }
    return { num: bestNum, den: bestDen };
  });
  const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);
  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const commonDen = fractions.reduce((acc, item) => lcm(acc, item.den), 1);
  let coefficients = fractions.map((item) => Math.round((item.num * commonDen) / item.den));
  if (coefficients.some((value) => value <= 0)) throw new Error("Could not convert coefficients to positive whole numbers.");
  const overall = coefficients.reduce((acc, value) => gcd(acc, value), coefficients[0]);
  coefficients = coefficients.map((value) => value / overall);
  const format = (list: string[], offset: number) =>
    list.map((compound, index) => `${coefficients[offset + index] === 1 ? "" : coefficients[offset + index]}${compound}`).join(" + ");
  return { coefficients, left, right, formatted: `${format(left, 0)} = ${format(right, left.length)}` };
}

/* ── Education helpers ─────────────────────────────────────────────────── */

export function calculateWeightedGpa(courses: Array<{ name: string; gradePoint: number; credits: number }>) {
  if (courses.length === 0) throw new Error("Add at least one course.");
  let totalPoints = 0;
  let totalCredits = 0;
  for (const course of courses) {
    if (!Number.isFinite(course.gradePoint) || course.gradePoint < 0) throw new Error("Grade points must be zero or more.");
    if (!Number.isFinite(course.credits) || course.credits <= 0) throw new Error("Credits must be greater than zero.");
    totalPoints += course.gradePoint * course.credits;
    totalCredits += course.credits;
  }
  const gpa = totalPoints / totalCredits;
  return { gpa: round(gpa, 3), totalPoints: round(totalPoints, 2), totalCredits, courses: courses.length };
}

export function calculateCgpa(semesters: Array<{ name: string; gpa: number; credits: number }>) {
  if (semesters.length === 0) throw new Error("Add at least one semester.");
  let total = 0;
  let credits = 0;
  for (const semester of semesters) {
    if (!Number.isFinite(semester.gpa) || semester.gpa < 0) throw new Error("Semester GPA must be zero or more.");
    if (!Number.isFinite(semester.credits) || semester.credits <= 0) throw new Error("Semester credits must be greater than zero.");
    total += semester.gpa * semester.credits;
    credits += semester.credits;
  }
  const cgpa = total / credits;
  return { cgpa: round(cgpa, 3), totalCredits: credits, percentage: round(cgpa * 9.5, 2), semesters: semesters.length };
}

export function calculateFinalGrade(input: { currentPercent: number; finalWeightPercent: number; desiredPercent: number }) {
  const current = Math.min(100, Math.max(0, input.currentPercent));
  const weight = Math.min(100, Math.max(1, input.finalWeightPercent));
  const desired = Math.min(100, Math.max(0, input.desiredPercent));
  const currentWeight = 100 - weight;
  const needed = (desired - (current * currentWeight) / 100) / (weight / 100);
  const maxFinal = current * (currentWeight / 100) + 100 * (weight / 100);
  const minFinal = (current * currentWeight) / 100;
  const required = Math.ceil(needed * 100) / 100;
  return {
    requiredFinalPercent: required,
    achievable: required <= 100,
    alreadySecured: required <= 0,
    maxPossiblePercent: round(maxFinal, 2),
    minPossiblePercent: round(minFinal, 2),
    weightPercent: weight,
  };
}

export function buildMultiplicationTable(number: number, upTo = 10, style: "horizontal" | "grid" = "horizontal"): string {
  const n = Math.floor(number);
  if (!Number.isFinite(n) || n < 1 || n > 1000) throw new Error("Choose a number between 1 and 1000.");
  const limit = Math.min(50, Math.max(1, Math.floor(upTo || 10)));
  if (style === "grid") {
    const header = ["×", ...Array.from({ length: limit }, (_, i) => String(i + 1))].join("\t");
    const rows = Array.from({ length: limit }, (_, r) =>
      [String(r + 1), ...Array.from({ length: limit }, (_, c) => String((r + 1) * (c + 1)))].join("\t")
    );
    return [header, ...rows].join("\n");
  }
  return Array.from({ length: limit }, (_, i) => `${n} × ${i + 1} = ${n * (i + 1)}`).join("\n");
}

export function calculateReadingWpm(words: number, seconds: number): { wpm: number; wordsPerMinuteLabel: string } {
  if (!Number.isFinite(words) || words <= 0) throw new Error("Reading passage needs at least one word.");
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Timer must be greater than zero seconds.");
  const wpm = words / (seconds / 60);
  return { wpm: Math.round(wpm), wordsPerMinuteLabel: `${Math.round(wpm)} WPM` };
}

export function calculateTypingStats(typed: string, target: string, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Timer must be greater than zero.");
  const targetChars = Array.from(target);
  const typedChars = Array.from(typed);
  let correct = 0;
  let incorrect = 0;
  const limit = Math.min(targetChars.length, typedChars.length);
  for (let i = 0; i < limit; i += 1) {
    if (typedChars[i] === targetChars[i]) correct += 1;
    else incorrect += 1;
  }
  const extra = Math.max(0, typedChars.length - targetChars.length);
  const minutes = seconds / 60;
  const grossWpm = typedChars.length / 5 / minutes;
  const netWpm = Math.max(0, (typedChars.length - incorrect - extra) / 5 / minutes);
  const accuracy = typedChars.length === 0 ? 0 : Math.max(0, ((typedChars.length - incorrect - extra) / typedChars.length) * 100);
  return {
    wpm: Math.round(netWpm),
    rawWpm: Math.round(grossWpm),
    accuracy: Math.round(accuracy * 10) / 10,
    correctChars: correct,
    incorrectChars: incorrect + extra,
    totalTyped: typedChars.length,
    minutes: round(minutes, 3),
  };
}

/* ── Health helpers ────────────────────────────────────────────────────── */

export function calculateBodyFatNavy(input: { gender: "male" | "female"; heightCm: number; neckCm: number; waistCm: number; hipCm: number }) {
  const { gender } = input;
  const height = assertPositive(input.heightCm, "Height") / 2.54;
  const neck = assertPositive(input.neckCm, "Neck") / 2.54;
  const waist = assertPositive(input.waistCm, "Waist") / 2.54;
  const hip = gender === "female" ? assertPositive(input.hipCm, "Hip") / 2.54 : 0;
  if (gender === "female" && waist + hip - neck <= 0) throw new Error("Check the waist, hip and neck measurements.");
  if (gender === "male" && waist - neck <= 0) throw new Error("Waist must be larger than neck for the US Navy method.");
  const log10 = Math.log10;
  const bodyFat =
    gender === "male"
      ? 495 / (1.0324 - 0.19077 * log10(waist - neck) + 0.15456 * log10(height)) - 450
      : 495 / (1.29579 - 0.35004 * log10(waist + hip - neck) + 0.221 * log10(height)) - 450;
  if (!Number.isFinite(bodyFat) || bodyFat <= 0 || bodyFat > 70) throw new Error("Measurements are outside the expected range. Check units and values.");
  const category =
    gender === "male"
      ? bodyFat < 6 ? "Essential fat" : bodyFat < 14 ? "Athletic" : bodyFat < 18 ? "Fit" : bodyFat < 25 ? "Average" : "Above average"
      : bodyFat < 14 ? "Essential fat" : bodyFat < 21 ? "Athletic" : bodyFat < 25 ? "Fit" : bodyFat < 32 ? "Average" : "Above average";
  return { bodyFatPercent: round(bodyFat, 1), category };
}

export function calculateHeartRateZones(input: { age: number; restingHr: number; method: "max" | "karvonen" }) {
  const age = Math.min(100, Math.max(10, input.age));
  const resting = Math.min(120, Math.max(30, input.restingHr || 60));
  const maxHr = 220 - age;
  if (input.method === "karvonen" && resting >= maxHr) throw new Error("Resting heart rate must be lower than maximum heart rate.");
  const zones = [
    { name: "Zone 1 · Recovery", low: 50, high: 60 },
    { name: "Zone 2 · Endurance", low: 60, high: 70 },
    { name: "Zone 3 · Aerobic", low: 70, high: 80 },
    { name: "Zone 4 · Threshold", low: 80, high: 90 },
    { name: "Zone 5 · Maximum", low: 90, high: 100 },
  ].map((zone) => {
    const low = input.method === "karvonen" ? resting + ((maxHr - resting) * zone.low) / 100 : (maxHr * zone.low) / 100;
    const high = input.method === "karvonen" ? resting + ((maxHr - resting) * zone.high) / 100 : (maxHr * zone.high) / 100;
    return { ...zone, lowBpm: Math.round(low), highBpm: Math.round(high) };
  });
  return { maxHr, restingHr: resting, method: input.method, zones };
}

export function calculateStepsToKm(input: { steps: number; strideCm?: number; heightCm?: number }) {
  const steps = Math.max(0, Math.floor(input.steps));
  if (!Number.isFinite(steps) || steps <= 0) throw new Error("Enter a number of steps greater than zero.");
  let stride = input.strideCm && input.strideCm > 0 ? input.strideCm : undefined;
  if (!stride && input.heightCm && input.heightCm > 0) stride = input.heightCm * 0.415;
  if (!stride) stride = 70;
  const km = (steps * stride) / 100000;
  return { steps, strideCm: round(stride, 1), km: round(km, 3), miles: round(km * 0.621371, 3), calories: Math.round(steps * 0.04), minutes: Math.round(steps / 100) };
}

function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) throw new Error("Use a date in YYYY-MM-DD format.");
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}
function isoFromUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}
function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86400000);
}

export function calculatePeriodCalendar(input: { lastPeriodIso: string; cycleDays: number; periodDays: number; cycles?: number }) {
  const last = parseIsoDate(input.lastPeriodIso);
  const cycle = Math.min(60, Math.max(18, Math.floor(input.cycleDays || 28)));
  const period = Math.min(15, Math.max(1, Math.floor(input.periodDays || 5)));
  const count = Math.min(12, Math.max(1, Math.floor(input.cycles || 6)));
  const periods = Array.from({ length: count }, (_, i) => {
    const start = addDays(last, cycle * i);
    return {
      start: isoFromUtc(start),
      end: isoFromUtc(addDays(start, period - 1)),
      ovulation: isoFromUtc(addDays(start, cycle - 14)),
      fertileStart: isoFromUtc(addDays(start, cycle - 19)),
      fertileEnd: isoFromUtc(addDays(start, cycle - 13)),
    };
  });
  return { lastPeriod: isoFromUtc(last), cycleDays: cycle, periodDays: period, periods };
}
