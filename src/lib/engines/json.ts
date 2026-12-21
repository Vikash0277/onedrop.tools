import type {
  EngineInput,
  EngineIssue,
  EngineOutput,
  ToolEngine,
} from "./types";
import {
  EngineError,
  assertValid,
  reportProgress,
  throwIfAborted,
} from "./runtime";

export type JsonMode = "format" | "minify";

export interface JsonOptions {
  mode: JsonMode;
  indent: 2 | 4;
}

export interface JsonData {
  lines: number;
  chars: number;
}

export function parseJson(
  text: string
):
  | { ok: true; value: unknown }
  | { ok: false; issue: EngineIssue } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (error) {
    return {
      ok: false,
      issue: {
        code: "invalid-json",
        message: error instanceof Error ? error.message : "Invalid JSON.",
      },
    };
  }
}

export function getJsonIssue(text: string): EngineIssue | null {
  if (!text.trim()) return null;
  const parsed = parseJson(text);
  return parsed.ok ? null : parsed.issue;
}

export function stringifyJson(text: string, options: JsonOptions): string {
  if (!text.trim()) return "";
  const parsed = parseJson(text);
  if (!parsed.ok) throw new EngineError([parsed.issue]);
  if (options.mode === "minify") {
    return JSON.stringify(parsed.value);
  }
  return JSON.stringify(parsed.value, null, options.indent);
}

/** Format when the text is valid JSON, otherwise leave it untouched. */
export function formatJsonIfValid(text: string, indent: 2 | 4): string {
  const parsed = parseJson(text);
  if (!parsed.ok) return text;
  return JSON.stringify(parsed.value, null, indent);
}

export function validateJsonInput(
  input: EngineInput,
  options: JsonOptions
): EngineIssue[] {
  const issues: EngineIssue[] = [];

  if (options.indent !== 2 && options.indent !== 4) {
    issues.push({
      code: "invalid-indent",
      message: "Indentation must be 2 or 4 spaces.",
    });
  }

  if (input.text?.trim()) {
    const parsed = parseJson(input.text);
    if (!parsed.ok) issues.push(parsed.issue);
  }

  return issues;
}

export const jsonEngine: ToolEngine<
  EngineInput,
  JsonOptions,
  EngineOutput<JsonData>
> = {
  id: "text.json",
  inputKinds: ["text"],
  defaultOptions: { mode: "format", indent: 2 },
  validate: validateJsonInput,
  async run(input, options, ctx) {
    throwIfAborted(ctx.signal);
    reportProgress(ctx, {
      phase: "processing",
      completed: 0,
      total: 1,
      label: "Validating JSON",
    });

    assertValid(validateJsonInput(input, options));
    const text = stringifyJson(input.text ?? "", options);
    throwIfAborted(ctx.signal);

    reportProgress(ctx, {
      phase: "finishing",
      completed: 1,
      total: 1,
      label: "Done",
    });

    return {
      outputs: [
        {
          id: "json",
          kind: "text",
          label: options.mode === "minify" ? "Minified JSON" : "Formatted JSON",
          text,
          fileName:
            options.mode === "minify" ? "minified.json" : "formatted.json",
          mimeType: "application/json",
          data: {
            lines: text ? text.split("\n").length : 0,
            chars: text.length,
          },
        },
      ],
    };
  },
};
