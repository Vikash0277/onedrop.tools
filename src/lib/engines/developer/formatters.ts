import { parseJson } from "../json";

export function formatXml(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Add XML content first.");

  const tokens =
    trimmed.match(
      /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/?[^>]+>|[^<]+/g
    ) ?? [];
  if (tokens.length === 0) throw new Error("No XML tags were found.");

  const lines: string[] = [];
  const stack: string[] = [];
  let depth = 0;
  const pad = () => "  ".repeat(depth);

  const tagName = (token: string): string => {
    const match = token.match(/^<\/?\s*([A-Za-z_][\w:.-]*)/);
    if (!match) throw new Error(`Could not read the tag ${token.slice(0, 40)}.`);
    return match[1];
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index].trim();
    if (!token) continue;

    if (
      token.startsWith("<!--") ||
      token.startsWith("<![CDATA[") ||
      token.startsWith("<!DOCTYPE")
    ) {
      lines.push(`${pad()}${token}`);
      continue;
    }

    if (token.startsWith("</")) {
      const name = tagName(token);
      const expected = stack.pop();
      if (!expected || expected !== name) {
        throw new Error(
          expected
            ? `Mismatched closing tag </${name}>; expected </${expected}>.`
            : `Unexpected closing tag </${name}>.`
        );
      }
      depth = Math.max(0, depth - 1);
      lines.push(`${pad()}${token}`);
      continue;
    }

    if (token.startsWith("<")) {
      if (token.startsWith("<?") || token.endsWith("/>")) {
        lines.push(`${pad()}${token}`);
        continue;
      }

      const name = tagName(token);
      const next = tokens[index + 1]?.trim();
      const afterNext = tokens[index + 2]?.trim();
      if (
        next &&
        !next.startsWith("<") &&
        afterNext === `</${name}>`
      ) {
        lines.push(`${pad()}${token}${next}${afterNext}`);
        index += 2;
        continue;
      }

      lines.push(`${pad()}${token}`);
      stack.push(name);
      depth += 1;
      continue;
    }

    lines.push(`${pad()}${token}`);
  }

  if (stack.length > 0) {
    throw new Error(`Unclosed element <${stack[stack.length - 1]}>.`);
  }

  return lines.join("\n");
}

export function minifyCss(input: string): string {
  if (!input.trim()) throw new Error("Add CSS content first.");

  const noSpaceAround = new Set(["{", "}", ",", ":", ";", ">", "~"]);
  let output = "";
  let quote: string | null = null;
  let pendingSpace = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];

    if (quote) {
      output += char;
      if (char === "\\") {
        output += input[index + 1] ?? "";
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      if (pendingSpace && output && !noSpaceAround.has(output[output.length - 1])) {
        output += " ";
      }
      pendingSpace = false;
      quote = char;
      output += char;
      continue;
    }

    if (char === "/" && input[index + 1] === "*") {
      const end = input.indexOf("*/", index + 2);
      if (end === -1) throw new Error("CSS contains an unterminated comment.");
      const comment = input.slice(index, end + 2);
      if (comment.startsWith("/*!")) {
        if (pendingSpace && output) output += " ";
        output += comment;
      }
      pendingSpace = false;
      index = end + 1;
      continue;
    }

    if (/\s/.test(char)) {
      pendingSpace = true;
      continue;
    }

    if (pendingSpace) {
      const previous = output[output.length - 1];
      if (
        output &&
        previous &&
        !noSpaceAround.has(previous) &&
        !noSpaceAround.has(char)
      ) {
        output += " ";
      }
      pendingSpace = false;
    }

    if (char === "}" && output.endsWith(";")) {
      output = output.slice(0, -1);
    }
    output += char;
  }

  if (quote) throw new Error("CSS contains an unterminated string.");
  return output;
}

export async function formatHtml(input: string): Promise<string> {
  if (!input.trim()) throw new Error("Add HTML content first.");
  const prettier = await import("prettier/standalone");
  const html = await import("prettier/plugins/html");
  try {
    return await prettier.format(input, {
      parser: "html",
      plugins: [html],
      printWidth: 90,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown HTML error";
    throw new Error(`Could not format HTML: ${message}`);
  }
}

export async function formatCss(input: string): Promise<string> {
  if (!input.trim()) throw new Error("Add CSS content first.");
  const prettier = await import("prettier/standalone");
  const postcss = await import("prettier/plugins/postcss");
  try {
    return await prettier.format(input, {
      parser: "css",
      plugins: [postcss],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown CSS error";
    throw new Error(`Could not format CSS: ${message}`);
  }
}

export async function formatJavaScript(input: string): Promise<string> {
  if (!input.trim()) throw new Error("Add JavaScript content first.");
  const prettier = await import("prettier/standalone");
  const babel = await import("prettier/plugins/babel");
  const estree = await import("prettier/plugins/estree");
  try {
    return await prettier.format(input, {
      parser: "babel",
      plugins: [babel, estree],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown JavaScript error";
    throw new Error(`Could not format JavaScript: ${message}`);
  }
}

export async function minifyJavaScript(input: string): Promise<string> {
  if (!input.trim()) throw new Error("Add JavaScript content first.");
  const { minify } = await import("terser");
  try {
    const result = await minify(input, {
      compress: true,
      mangle: true,
    });
    if (typeof result.code !== "string") {
      throw new Error("Could not minify this JavaScript.");
    }
    return result.code;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Could not")) {
      throw error;
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Could not minify JavaScript: ${message}`);
  }
}

export async function formatSql(input: string): Promise<string> {
  if (!input.trim()) throw new Error("Add SQL content first.");
  const { format } = await import("sql-formatter");
  try {
    return format(input, {
      language: "sql",
      keywordCase: "upper",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown SQL error";
    throw new Error(`Could not format SQL: ${message}`);
  }
}

export function minifyJsonText(input: string): string {
  if (!input.trim()) throw new Error("Add JSON content to minify.");
  const parsed = parseJson(input);
  if (!parsed.ok) throw new Error(`Invalid JSON: ${parsed.issue.message}`);
  return JSON.stringify(parsed.value);
}
