export function parseNameList(input: string): string[] {
  return input
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function pickRandom<T>(items: readonly T[], rng: () => number = Math.random): T {
  if (items.length === 0) {
    throw new Error("Add at least one item first.");
  }
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

export type CoinSide = "Heads" | "Tails";

export function flipCoin(rng: () => number = Math.random): CoinSide {
  return rng() < 0.5 ? "Heads" : "Tails";
}

export interface DiceRollOptions {
  count: number;
  sides: number;
}

export interface DiceRollResult {
  values: number[];
  total: number;
  count: number;
  sides: number;
}

export function rollDice(
  options: DiceRollOptions,
  rng: () => number = Math.random
): DiceRollResult {
  const count = Math.round(options.count);
  const sides = Math.round(options.sides);
  if (!Number.isFinite(count) || count < 1 || count > 20) {
    throw new Error("Choose between 1 and 20 dice.");
  }
  if (!Number.isFinite(sides) || sides < 2 || sides > 1000) {
    throw new Error("A die must have between 2 and 1000 sides.");
  }
  const values = Array.from({ length: count }, () =>
    Math.min(sides, Math.floor(rng() * sides) + 1)
  );
  return {
    values,
    total: values.reduce((sum, value) => sum + value, 0),
    count,
    sides,
  };
}
