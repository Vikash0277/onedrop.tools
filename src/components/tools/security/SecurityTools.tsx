"use client";

import { useState } from "react";
import { Check, ShieldCheck, Sparkles, Upload } from "lucide-react";
import {
  generatePassword,
  generateRandomNumbers,
  generateRandomString,
  hashBytes,
  hashText,
  measurePasswordStrength,
  type HashAlgorithm,
  type PasswordOptions,
} from "@/lib/engines/security";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

function CheckboxRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function PasswordGenerator() {
  const [length, setLength] = useState(16);
  const [lowercase, setLowercase] = useState(true);
  const [uppercase, setUppercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    const options: PasswordOptions = {
      length,
      lowercase,
      uppercase,
      numbers,
      symbols,
      excludeAmbiguous,
    };
    try {
      setPassword(generatePassword(options));
      setError(null);
    } catch (err) {
      setPassword("");
      setError(err instanceof Error ? err.message : "Could not generate a password.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1 space-y-1.5">
          <label htmlFor="password-length" className={labelClass}>
            Password length: {length}
          </label>
          <input
            id="password-length"
            type="range"
            min={4}
            max={64}
            value={length}
            onChange={(event) => setLength(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Generate password</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-4">
        <CheckboxRow label="Lowercase a–z" checked={lowercase} onChange={setLowercase} />
        <CheckboxRow label="Uppercase A–Z" checked={uppercase} onChange={setUppercase} />
        <CheckboxRow label="Numbers 0–9" checked={numbers} onChange={setNumbers} />
        <CheckboxRow label="Symbols" checked={symbols} onChange={setSymbols} />
        <CheckboxRow label="Exclude similar characters" checked={excludeAmbiguous} onChange={setExcludeAmbiguous} />
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="password-output" className={labelClass}>
            Generated password
          </label>
          <ResultActions value={password} fileName="password.txt" />
        </div>
        <textarea
          id="password-output"
          value={password}
          readOnly
          rows={2}
          placeholder="Click Generate password to create a random password"
          className={`${inputClass} leading-relaxed`}
        />
        <p className="text-xs text-[var(--text-muted)]">
          Generated locally with your browser&rsquo;s secure random number generator. Nothing is stored or sent.
        </p>
      </div>
    </div>
  );
}

export function PasswordStrengthChecker() {
  const [password, setPassword] = useState("");
  const strength = measurePasswordStrength(password);
  const activeBars = password ? strength.score + 1 : 0;

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="strength-password" className={labelClass}>
            Password to check
          </label>
          <button
            type="button"
            onClick={() => setPassword("")}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            Clear
          </button>
        </div>
        <input
          id="strength-password"
          type="text"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Type a password to check its strength…"
          autoComplete="off"
          spellCheck={false}
          className={inputClass}
        />
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {password ? strength.label : "Waiting for input"}
          </span>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            ~{strength.entropyBits} bits entropy
          </span>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((index) => (
            <span
              key={index}
              className={`h-2 rounded-full ${
                index < activeBars
                  ? strength.score >= 3
                    ? "bg-[var(--success)]"
                    : strength.score >= 2
                      ? "bg-[var(--warning)]"
                      : "bg-[var(--danger)]"
                  : "bg-[var(--border-subtle)]"
              }`}
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
          {[
            ["12+ characters", strength.checks.length],
            ["Lowercase", strength.checks.lowercase],
            ["Uppercase", strength.checks.uppercase],
            ["Number", strength.checks.number],
            ["Symbol", strength.checks.symbol],
            ["No triples", strength.checks.noRepeats],
          ].map(([label, passed]) => (
            <span key={String(label)} className="inline-flex items-center gap-1.5">
              <Check
                className={`h-3.5 w-3.5 ${passed ? "text-[var(--success)]" : "text-[var(--text-muted)]"}`}
                aria-hidden="true"
              />
              <span>{label}</span>
            </span>
          ))}
        </div>
        {password && (
          <ul className="mt-4 space-y-1 text-xs text-[var(--text-secondary)]">
            {strength.suggestions.map((suggestion) => (
              <li key={suggestion}>• {suggestion}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function RandomStringGenerator() {
  const [length, setLength] = useState(24);
  const [lowercase, setLowercase] = useState(true);
  const [uppercase, setUppercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setValue(
        generateRandomString({ length, lowercase, uppercase, numbers, symbols })
      );
      setError(null);
    } catch (err) {
      setValue("");
      setError(err instanceof Error ? err.message : "Could not generate a string.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-48 flex-1 space-y-1.5">
          <label htmlFor="random-string-length" className={labelClass}>
            Length: {length}
          </label>
          <input
            id="random-string-length"
            type="range"
            min={1}
            max={128}
            value={length}
            onChange={(event) => setLength(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Generate string</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-4">
        <CheckboxRow label="Lowercase" checked={lowercase} onChange={setLowercase} />
        <CheckboxRow label="Uppercase" checked={uppercase} onChange={setUppercase} />
        <CheckboxRow label="Numbers" checked={numbers} onChange={setNumbers} />
        <CheckboxRow label="Symbols" checked={symbols} onChange={setSymbols} />
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="random-string-output" className={labelClass}>
            Random string
          </label>
          <ResultActions value={value} fileName="random-string.txt" />
        </div>
        <textarea
          id="random-string-output"
          value={value}
          readOnly
          rows={3}
          placeholder="Click Generate string to create a random value"
          className={`${inputClass} break-all leading-relaxed`}
        />
      </div>
    </div>
  );
}

export function RandomNumberGenerator() {
  const [count, setCount] = useState(6);
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(49);
  const [unique, setUnique] = useState(true);
  const [sorted, setSorted] = useState(true);
  const [values, setValues] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setValues(generateRandomNumbers({ count, min, max, unique, sorted }));
      setError(null);
    } catch (err) {
      setValues([]);
      setError(err instanceof Error ? err.message : "Could not generate numbers.");
    }
  };

  const output = values.join(", ");

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="random-number-count" className={labelClass}>
            How many numbers?
          </label>
          <input
            id="random-number-count"
            type="number"
            min={1}
            max={1000}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="random-number-min" className={labelClass}>
            Minimum
          </label>
          <input
            id="random-number-min"
            type="number"
            value={min}
            onChange={(event) => setMin(Number(event.target.value))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="random-number-max" className={labelClass}>
            Maximum
          </label>
          <input
            id="random-number-max"
            type="number"
            value={max}
            onChange={(event) => setMax(Number(event.target.value))}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <CheckboxRow label="Unique values only" checked={unique} onChange={setUnique} />
        <CheckboxRow label="Sort from lowest to highest" checked={sorted} onChange={setSorted} />
        <button type="button" onClick={generate} className={primaryButton}>
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Generate numbers</span>
        </button>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="random-number-output" className={labelClass}>
            Random numbers
          </label>
          <ResultActions value={output} fileName="random-numbers.txt" />
        </div>
        <textarea
          id="random-number-output"
          value={output}
          readOnly
          rows={3}
          placeholder="Click Generate numbers to draw values"
          className={`${inputClass} leading-relaxed`}
        />
      </div>
    </div>
  );
}

const HASH_ALGORITHMS: HashAlgorithm[] = ["MD5", "SHA-1", "SHA-256"];

interface HashGeneratorProps {
  preset?: HashAlgorithm[];
  buttonLabel?: string;
  outputFileName?: string;
}

export function HashGenerator({
  preset,
  buttonLabel = "Generate hashes",
  outputFileName = "hashes.txt",
}: HashGeneratorProps = {}) {
  const [input, setInput] = useState("");
  const [selected, setSelected] = useState<HashAlgorithm[]>(
    preset ? [...preset] : [...HASH_ALGORITHMS]
  );
  const [report, setReport] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggleAlgorithm = (algorithm: HashAlgorithm, checked: boolean) => {
    setSelected((prev) =>
      checked ? [...new Set([...prev, algorithm])] : prev.filter((item) => item !== algorithm)
    );
  };

  const generate = async () => {
    if (!input) {
      setError("Type or paste some text to hash first.");
      setReport("");
      return;
    }
    if (selected.length === 0) {
      setError("Select at least one hash algorithm.");
      setReport("");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const lines: string[] = [];
      for (const algorithm of HASH_ALGORITHMS) {
        if (!selected.includes(algorithm)) continue;
        lines.push(`${algorithm}: ${await hashText(input, algorithm)}`);
      }
      setReport(lines.join("\n"));
    } catch (err) {
      setReport("");
      setError(err instanceof Error ? err.message : "Could not hash this text.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="hash-text-input" className={labelClass}>
          Text input
        </label>
        <textarea
          id="hash-text-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={8}
          spellCheck={false}
          placeholder="Paste text to generate MD5, SHA-1 and SHA-256 hashes…"
          className={`${inputClass} leading-relaxed`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {HASH_ALGORITHMS.map((algorithm) => (
          <CheckboxRow
            key={algorithm}
            label={algorithm}
            checked={selected.includes(algorithm)}
            onChange={(checked) => toggleAlgorithm(algorithm, checked)}
          />
        ))}
        <button type="button" onClick={() => void generate()} disabled={busy} className={primaryButton}>
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? "Hashing…" : buttonLabel}</span>
        </button>
      </div>

      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="hash-text-output" className={labelClass}>
            Hash output
          </label>
          <ResultActions value={report} fileName={outputFileName} />
        </div>
        <textarea
          id="hash-text-output"
          value={report}
          readOnly
          rows={6}
          spellCheck={false}
          placeholder="Hashes appear here"
          className={`${inputClass} leading-relaxed`}
        />
      </div>
    </div>
  );
}

export function Md5Generator() {
  return (
    <HashGenerator
      preset={["MD5"]}
      buttonLabel="Generate MD5 hash"
      outputFileName="md5-hash.txt"
    />
  );
}

export function Sha256Generator() {
  return (
    <HashGenerator
      preset={["SHA-256"]}
      buttonLabel="Generate SHA-256 hash"
      outputFileName="sha256-hash.txt"
    />
  );
}

export function FileHashChecker() {
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [hashes, setHashes] = useState<Record<HashAlgorithm, string> | null>(null);
  const [expected, setExpected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    setHashes(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const md5 = await hashBytes(bytes, "MD5");
      const sha1 = await hashBytes(bytes, "SHA-1");
      const sha256 = await hashBytes(bytes, "SHA-256");
      setFileName(file.name);
      setFileSize(file.size);
      setHashes({ MD5: md5, "SHA-1": sha1, "SHA-256": sha256 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not hash this file.");
    } finally {
      setBusy(false);
    }
  };

  const normalizedExpected = expected.trim().toLowerCase();
  const matchedAlgorithm = hashes && normalizedExpected
    ? HASH_ALGORITHMS.find((algorithm) => hashes[algorithm].toLowerCase() === normalizedExpected)
    : undefined;
  const report = hashes
    ? [
        `File: ${fileName}`,
        `Size: ${fileSize} bytes`,
        ...HASH_ALGORITHMS.map((algorithm) => `${algorithm}: ${hashes[algorithm]}`),
      ].join("\n")
    : "";

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="file-hash-input" className={labelClass}>
          Choose a file to hash locally
        </label>
        <input
          id="file-hash-input"
          type="file"
          onChange={(event) => void handleFile(event)}
          className="block w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-3 text-sm text-[var(--text-secondary)]"
        />
        <p className="text-xs text-[var(--text-muted)]">
          The file stays on your device and is read in memory without uploading.
        </p>
      </div>

      {busy && <p className="text-sm text-[var(--text-secondary)]">Hashing {fileName || "file"}…</p>}
      {error && <ErrorAlert message={error} />}

      {hashes && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">{fileName}</p>
              <p className="font-mono text-xs text-[var(--text-muted)]">
                {fileSize.toLocaleString()} bytes
              </p>
            </div>
            <ResultActions value={report} fileName={`${fileName}.hashes.txt`} />
          </div>

          <div className="space-y-2">
            {HASH_ALGORITHMS.map((algorithm) => (
              <div
                key={algorithm}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {algorithm}
                  </span>
                  {matchedAlgorithm === algorithm && (
                    <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      Matches expected hash
                    </span>
                  )}
                </div>
                <p className="mt-1 break-all font-mono text-sm text-[var(--text-secondary)]">
                  {hashes[algorithm]}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="file-hash-expected" className={labelClass}>
              Compare with an expected hash (optional)
            </label>
            <input
              id="file-hash-expected"
              value={expected}
              onChange={(event) => setExpected(event.target.value)}
              placeholder="Paste MD5, SHA-1 or SHA-256 digest"
              spellCheck={false}
              className={inputClass}
            />
            {normalizedExpected && !matchedAlgorithm && (
              <p className="text-xs text-[var(--text-muted)]">
                No match against the three digests above.
              </p>
            )}
          </div>
        </div>
      )}

      {!hashes && !busy && (
        <div className="flex items-center gap-2 rounded-2xl border border-dashed border-[var(--border-subtle)] px-4 py-8 text-sm text-[var(--text-secondary)]">
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>Select a file above to calculate its hashes.</span>
        </div>
      )}
    </div>
  );
}
