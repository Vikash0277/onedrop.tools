export type AngleMode = "deg" | "rad";

type Token =
  | { type: "number"; value: number }
  | { type: "const"; value: number }
  | { type: "func"; value: string }
  | { type: "op"; value: string }
  | { type: "lparen" }
  | { type: "rparen" };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

const FUNCTIONS = new Set([
  "sin",
  "cos",
  "tan",
  "asin",
  "acos",
  "atan",
  "sinh",
  "cosh",
  "tanh",
  "log",
  "ln",
  "sqrt",
  "cbrt",
  "abs",
  "exp",
  "round",
  "floor",
  "ceil",
]);

function finiteResult(value: number, message = "The result is not a finite number."): number {
  if (!Number.isFinite(value)) throw new Error(message);
  return value;
}

function tokenize(input: string): Token[] {
  const normalized = input
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/π/g, "pi")
    .replace(/√/g, "sqrt")
    .replace(/\s+/g, "");

  if (!normalized) throw new Error("Enter an expression to evaluate.");

  const tokens: Token[] = [];
  let index = 0;

  while (index < normalized.length) {
    const char = normalized[index];

    if (/[0-9.]/.test(char)) {
      const match = normalized
        .slice(index)
        .match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
      if (!match) throw new Error(`Invalid number near "${normalized.slice(index)}".`);
      const value = Number(match[0]);
      if (!Number.isFinite(value)) throw new Error(`Invalid number "${match[0]}".`);
      tokens.push({ type: "number", value });
      index += match[0].length;
      continue;
    }

    if (/[a-zA-Z]/.test(char)) {
      const match = normalized.slice(index).match(/^[a-zA-Z][a-zA-Z0-9]*/);
      const name = (match ? match[0] : char).toLowerCase();
      if (name in CONSTANTS) {
        tokens.push({ type: "const", value: CONSTANTS[name] });
      } else if (FUNCTIONS.has(name)) {
        tokens.push({ type: "func", value: name });
      } else {
        throw new Error(`Unknown function or constant "${name}".`);
      }
      index += name.length;
      continue;
    }

    if (char === "+" || char === "-" || char === "*" || char === "/" || char === "^" || char === "!" || char === "%") {
      tokens.push({ type: "op", value: char });
      index += 1;
      continue;
    }

    if (char === "(") {
      tokens.push({ type: "lparen" });
      index += 1;
      continue;
    }
    if (char === ")") {
      tokens.push({ type: "rparen" });
      index += 1;
      continue;
    }

    throw new Error(`Unexpected character "${char}".`);
  }

  return tokens;
}

function factorial(value: number): number {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error("Factorial is defined for non-negative whole numbers only.");
  }
  if (value > 170) throw new Error("Factorial is too large to calculate.");
  let result = 1;
  for (let i = 2; i <= value; i += 1) result *= i;
  return result;
}

function applyFunction(name: string, value: number, angleMode: AngleMode): number {
  const toRadians = (angle: number) => (angleMode === "deg" ? (angle * Math.PI) / 180 : angle);
  const fromRadians = (angle: number) => (angleMode === "deg" ? (angle * 180) / Math.PI : angle);

  switch (name) {
    case "sin":
      return finiteResult(Math.sin(toRadians(value)));
    case "cos":
      return finiteResult(Math.cos(toRadians(value)));
    case "tan": {
      const radians = toRadians(value);
      if (Math.abs(Math.cos(radians)) < 1e-12) {
        throw new Error("tan is undefined at this angle.");
      }
      return finiteResult(Math.tan(radians));
    }
    case "asin":
      if (value < -1 || value > 1) throw new Error("asin needs an input between -1 and 1.");
      return fromRadians(Math.asin(value));
    case "acos":
      if (value < -1 || value > 1) throw new Error("acos needs an input between -1 and 1.");
      return fromRadians(Math.acos(value));
    case "atan":
      return fromRadians(Math.atan(value));
    case "sinh":
      return finiteResult(Math.sinh(value));
    case "cosh":
      return finiteResult(Math.cosh(value));
    case "tanh":
      return finiteResult(Math.tanh(value));
    case "log":
      if (value <= 0) throw new Error("log needs a positive input.");
      return Math.log10(value);
    case "ln":
      if (value <= 0) throw new Error("ln needs a positive input.");
      return Math.log(value);
    case "sqrt":
      if (value < 0) throw new Error("Square root needs a non-negative input.");
      return Math.sqrt(value);
    case "cbrt":
      return Math.cbrt(value);
    case "abs":
      return Math.abs(value);
    case "exp":
      return finiteResult(Math.exp(value));
    case "round":
      return Math.round(value);
    case "floor":
      return Math.floor(value);
    case "ceil":
      return Math.ceil(value);
    default:
      throw new Error(`Unknown function "${name}".`);
  }
}

class Parser {
  private index = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly angleMode: AngleMode
  ) {}

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private consume(): Token {
    const token = this.tokens[this.index];
    if (!token) throw new Error("The expression ends unexpectedly.");
    this.index += 1;
    return token;
  }

  parse(): number {
    const value = this.parseExpression();
    if (this.index < this.tokens.length) {
      throw new Error("Check the expression for misplaced symbols.");
    }
    return finiteResult(value);
  }

  private parseExpression(): number {
    let value = this.parseTerm();
    while (true) {
      const token = this.peek();
      if (token?.type !== "op" || (token.value !== "+" && token.value !== "-")) break;
      this.consume();
      const right = this.parseTerm();
      value = token.value === "+" ? value + right : value - right;
      finiteResult(value);
    }
    return value;
  }

  private startsImplicitFactor(token: Token | undefined): boolean {
    if (!token) return false;
    return (
      token.type === "number" ||
      token.type === "const" ||
      token.type === "func" ||
      token.type === "lparen"
    );
  }

  private parseTerm(): number {
    let value = this.parseUnary();
    while (true) {
      const token = this.peek();
      if (token?.type === "op" && (token.value === "*" || token.value === "/")) {
        this.consume();
        const right = this.parseUnary();
        if (token.value === "/") {
          if (right === 0) throw new Error("Division by zero is not allowed.");
          value /= right;
        } else {
          value *= right;
        }
        finiteResult(value);
        continue;
      }
      if (this.startsImplicitFactor(token)) {
        const right = this.parseUnary();
        value *= right;
        finiteResult(value);
        continue;
      }
      break;
    }
    return value;
  }

  private parseUnary(): number {
    const token = this.peek();
    if (token?.type === "op" && (token.value === "+" || token.value === "-")) {
      this.consume();
      const value = this.parseUnary();
      return token.value === "-" ? -value : value;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    const token = this.peek();
    if (token?.type === "op" && token.value === "^") {
      this.consume();
      const exponent = this.parseUnary();
      const result = Math.pow(base, exponent);
      if (Number.isNaN(result)) throw new Error("This power is undefined.");
      return finiteResult(result, "The result is too large.");
    }
    return base;
  }

  private parsePostfix(): number {
    let value = this.parsePrimary();
    while (true) {
      const token = this.peek();
      if (token?.type !== "op" || (token.value !== "!" && token.value !== "%")) break;
      this.consume();
      value = token.value === "!" ? factorial(value) : value / 100;
      finiteResult(value);
    }
    return value;
  }

  private parsePrimary(): number {
    const token = this.consume();
    if (token.type === "number" || token.type === "const") return token.value;
    if (token.type === "func") {
      const open = this.consume();
      if (open.type !== "lparen") {
        throw new Error(`Use parentheses after ${token.value}, for example ${token.value}(30).`);
      }
      const argument = this.parseExpression();
      const close = this.consume();
      if (close.type !== "rparen") throw new Error("Missing a closing parenthesis.");
      return finiteResult(applyFunction(token.value, argument, this.angleMode));
    }
    if (token.type === "lparen") {
      const value = this.parseExpression();
      const close = this.consume();
      if (close.type !== "rparen") throw new Error("Missing a closing parenthesis.");
      return value;
    }
    throw new Error("Check the expression for missing values.");
  }
}

export function evaluateExpression(
  expression: string,
  options: { angleMode?: AngleMode } = {}
): number {
  const angleMode = options.angleMode ?? "deg";
  if (angleMode !== "deg" && angleMode !== "rad") {
    throw new Error("Choose a valid angle mode.");
  }
  const tokens = tokenize(expression);
  return new Parser(tokens, angleMode).parse();
}

export function formatScientificNumber(value: number, maxDecimals = 10): string {
  if (!Number.isFinite(value)) throw new Error("The result is not a finite number.");
  if (Object.is(value, -0) || Math.abs(value) < 1e-14) return "0";
  const absolute = Math.abs(value);
  if (absolute >= 1e12 || absolute < 1e-9) {
    return value
      .toExponential(8)
      .replace(/(\.\d*?[1-9])0+e/, "$1e")
      .replace(/\.0+e/, "e");
  }
  const rounded = Number(value.toFixed(maxDecimals));
  return String(rounded);
}
