"use client";

import { useRef, useState } from "react";
import { Lock, RefreshCw, RotateCcw } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  calculatePasswordEntropy,
  decodeJwt,
  derivePbkdf2Key,
  encodeJwt,
  formatCrc32,
  generateApiKey,
  generateJwtSecret,
  generateRsaKeyPair,
  hashTextExtended,
  identifyHash,
  pemToDer,
  rsaDecryptText,
  rsaEncryptText,
  derToPem,
  verifyJwt,
  type ExtendedHashAlgorithm,
  type JwtAlgorithm,
  type Pbkdf2Hash,
  type SecretFormat,
  type VerifyJwtResult,
} from "@/lib/engines/securityPhase3";
import {
  cardClass,
  ErrorAlert,
  Field,
  inputClass,
  labelClass,
  OutputCard,
  primaryButton,
  secondaryButton,
  selectClass,
  textareaClass,
} from "./SecurityPhase3Ui";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ExtendedHashTool({ algorithm }: { algorithm: ExtendedHashAlgorithm }) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState<{ hex: string; base64: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const idPrefix = algorithm.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      setOutput(await hashTextExtended(input, algorithm));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not compute the hash.");
      setOutput(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field id={`${idPrefix}-input`} label="Text to hash">
        <textarea
          id={`${idPrefix}-input`}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type or paste text to hash…"
          className={textareaClass}
          spellCheck={false}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {busy ? "Hashing…" : `Generate ${algorithm} hash`}
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setOutput(null);
            setError(null);
          }}
          className={secondaryButton}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 lg:grid-cols-2">
        <OutputCard
          label="Hexadecimal digest"
          value={output?.hex ?? ""}
          fileName={`${algorithm.toLowerCase()}-hash.txt`}
          placeholder="The hexadecimal digest appears here."
        />
        <OutputCard
          label="Base64 digest"
          value={output?.base64 ?? ""}
          fileName={`${algorithm.toLowerCase()}-hash.b64.txt`}
          placeholder="The Base64 digest appears here."
        />
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        {algorithm} is computed locally with the Web Crypto API. Empty input hashes the empty string.
      </p>
    </div>
  );
}

export function Sha384Generator() {
  return <ExtendedHashTool algorithm="SHA-384" />;
}

export function Sha512Generator() {
  return <ExtendedHashTool algorithm="SHA-512" />;
}

const FORMAT_LABELS: Record<string, string> = {
  bcrypt: "Bcrypt password hash",
  crypt: "Unix crypt format",
  hex: "Hexadecimal digest",
  base64: "Base64-encoded digest",
  unknown: "Unrecognised format",
};

const CONFIDENCE_CLASS: Record<string, string> = {
  high: "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]",
  medium: "border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)]",
  low: "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]",
};

export function HashIdentifier() {
  const [input, setInput] = useState("");
  const trimmed = input.trim();
  const result = trimmed ? identifyHash(input) : null;

  return (
    <div className="space-y-4">
      <Field
        id="hash-identifier-input"
        label="Hash to identify"
        hint="Paste a hash, checksum or password hash. Only its format and length are inspected."
      >
        <textarea
          id="hash-identifier-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="e.g. 5d41402abc4b2a76b9719d911017c592"
          className={textareaClass}
          spellCheck={false}
        />
      </Field>

      {result ? (
        <div className="space-y-3">
          <div className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Detected format</span>
              <button
                type="button"
                onClick={() => setInput("")}
                className={secondaryButton}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
            <p className="mt-2 font-mono text-base font-semibold text-[var(--text-primary)]">
              {FORMAT_LABELS[result.format] ?? result.format}
            </p>
            <p className="mt-1 text-base text-[var(--text-secondary)]">
              {result.candidates.length > 0
                ? `${result.candidates.length} possible algorithm${result.candidates.length === 1 ? "" : "s"} matched.`
                : "No common hash algorithm matched this value."}
            </p>
          </div>

          {result.candidates.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {result.candidates.map((candidate) => (
                <li key={candidate.name} className={`${cardClass} space-y-2`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
                      {candidate.name}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                        CONFIDENCE_CLASS[candidate.confidence] ?? CONFIDENCE_CLASS.low
                      }`}
                    >
                      {candidate.confidence} confidence
                    </span>
                  </div>
                  <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                    {candidate.note}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
          Paste a hash above to see likely algorithms and confidence levels.
        </div>
      )}
    </div>
  );
}

export function Crc32Calculator() {
  const [text, setText] = useState("");
  const [fileResult, setFileResult] = useState<{ name: string; size: number; report: string } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textReport = text ? formatCrc32(new TextEncoder().encode(text)) : "";

  const onFile = async (file: File) => {
    setFileError(null);
    if (file.size > 50 * 1024 * 1024) {
      setFileResult(null);
      setFileError("This file is larger than 50 MB. Choose a smaller file to keep the check responsive.");
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const report = formatCrc32(new Uint8Array(buffer));
      setFileResult({ name: file.name, size: file.size, report });
    } catch {
      setFileResult(null);
      setFileError("Could not read this file. Try selecting it again.");
    }
  };

  return (
    <div className="space-y-4">
      <Field id="crc32-text" label="Text to checksum">
        <textarea
          id="crc32-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type text to calculate its CRC32 checksum…"
          className={textareaClass}
          spellCheck={false}
        />
      </Field>
      <OutputCard
        label="Text CRC32 checksum"
        value={textReport}
        fileName="crc32-text.txt"
        placeholder="Type text above to see its CRC32 checksum."
      />

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>File checksum</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className={secondaryButton}>
              Choose file
            </button>
            {fileResult && (
              <button
                type="button"
                onClick={() => {
                  setFileResult(null);
                  setFileError(null);
                }}
                className={secondaryButton}
              >
                Remove file
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onFile(file);
              event.target.value = "";
            }}
          />
        </div>
        {fileError && <div className="mt-3"><ErrorAlert message={fileError} /></div>}
        {fileResult ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="break-all text-base font-medium text-[var(--text-primary)]">
                {fileResult.name} · {formatBytes(fileResult.size)}
              </span>
              <ResultActions value={fileResult.report} fileName="crc32-file.txt" />
            </div>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-base leading-relaxed text-[var(--text-primary)]">
              {fileResult.report}
            </pre>
          </div>
        ) : (
          !fileError && (
            <p className="mt-2 text-base text-[var(--text-muted)]">
              Choose a file to compute its CRC32 checksum locally. Files up to 50 MB are supported.
            </p>
          )
        )}
      </div>
    </div>
  );
}

export function PasswordEntropyCalculator() {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const result = password ? calculatePasswordEntropy(password) : null;

  const ratingClass =
    result && (result.rating === "Strong" || result.rating === "Very strong")
      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
      : result && result.rating === "Fair"
        ? "border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)]"
        : "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]";

  const characterSets = result
    ? [
        result.hasLowercase ? "lowercase" : null,
        result.hasUppercase ? "uppercase" : null,
        result.hasDigits ? "digits" : null,
        result.hasSymbols ? "symbols" : null,
      ].filter((item): item is string => item !== null)
    : [];

  return (
    <div className="space-y-4">
      <Field id="entropy-password" label="Password to evaluate">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="entropy-password"
            type={visible ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Type a password to estimate its entropy…"
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" onClick={() => setVisible((value) => !value)} className={secondaryButton}>
            {visible ? "Hide" : "Show"}
          </button>
        </div>
      </Field>

      {result ? (
        <div className="space-y-3">
          <div className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Estimated strength</span>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${ratingClass}`}>
                {result.rating}
              </span>
            </div>
            <p className="mt-2 font-mono text-3xl font-semibold text-[var(--text-primary)]">
              {result.bits.toFixed(1)} bits
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--bg-card)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)]"
                style={{ width: `${Math.min(100, result.bits)}%` }}
              />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <div>
                <span className={labelClass}>Length</span>
                <p className="font-mono text-base text-[var(--text-primary)]">{result.length}</p>
              </div>
              <div>
                <span className={labelClass}>Character pool</span>
                <p className="font-mono text-base text-[var(--text-primary)]">{result.poolSize}</p>
              </div>
              <div>
                <span className={labelClass}>Character sets</span>
                <p className="text-base text-[var(--text-primary)]">
                  {characterSets.length > 0 ? characterSets.join(", ") : "other characters"}
                </p>
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={cardClass}>
              <span className={labelClass}>Online attack estimate</span>
              <p className="mt-1 text-base font-medium text-[var(--text-primary)]">{result.onlineCrackTime}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Assumes about 100 guesses per second.</p>
            </div>
            <div className={cardClass}>
              <span className={labelClass}>Offline attack estimate</span>
              <p className="mt-1 text-base font-medium text-[var(--text-primary)]">{result.offlineCrackTime}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Assumes about 10 billion guesses per second.</p>
            </div>
          </div>
        </div>
      ) : (
        <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
          Enter a password to see its estimated entropy, character pool and attack-time estimates.
        </div>
      )}
    </div>
  );
}

export function Pbkdf2KeyDerivation() {
  const [password, setPassword] = useState("");
  const [salt, setSalt] = useState("");
  const [saltEncoding, setSaltEncoding] = useState<"utf8" | "hex">("utf8");
  const [hash, setHash] = useState<Pbkdf2Hash>("SHA-256");
  const [iterations, setIterations] = useState("600000");
  const [keyLength, setKeyLength] = useState("32");
  const [output, setOutput] = useState<{ hex: string; base64: string; keyLengthBytes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const derive = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await derivePbkdf2Key({
        password,
        salt,
        saltEncoding,
        hash,
        iterations: Number(iterations),
        keyLengthBytes: Number(keyLength),
      });
      setOutput(result);
    } catch (err) {
      setOutput(null);
      setError(err instanceof Error ? err.message : "Could not derive the PBKDF2 key.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field id="pbkdf2-password" label="Password or passphrase">
          <input
            id="pbkdf2-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter the password"
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <Field id="pbkdf2-salt" label="Salt">
          <input
            id="pbkdf2-salt"
            type="text"
            value={salt}
            onChange={(event) => setSalt(event.target.value)}
            placeholder={saltEncoding === "hex" ? "e.g. 00112233aabbccdd" : "e.g. random-salt-value"}
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field id="pbkdf2-hash" label="Hash algorithm">
          <select
            id="pbkdf2-hash"
            value={hash}
            onChange={(event) => setHash(event.target.value as Pbkdf2Hash)}
            className={selectClass}
          >
            <option value="SHA-256">SHA-256</option>
            <option value="SHA-512">SHA-512</option>
            <option value="SHA-1">SHA-1</option>
          </select>
        </Field>
        <Field id="pbkdf2-salt-encoding" label="Salt encoding">
          <select
            id="pbkdf2-salt-encoding"
            value={saltEncoding}
            onChange={(event) => setSaltEncoding(event.target.value as "utf8" | "hex")}
            className={selectClass}
          >
            <option value="utf8">UTF-8 text</option>
            <option value="hex">Hex bytes</option>
          </select>
        </Field>
        <Field id="pbkdf2-iterations" label="Iterations">
          <input
            id="pbkdf2-iterations"
            type="number"
            min={1}
            max={5000000}
            step={1000}
            value={iterations}
            onChange={(event) => setIterations(event.target.value)}
            className={inputClass}
          />
        </Field>
        <Field id="pbkdf2-keylen" label="Key length (bytes)">
          <input
            id="pbkdf2-keylen"
            type="number"
            min={1}
            max={128}
            value={keyLength}
            onChange={(event) => setKeyLength(event.target.value)}
            className={inputClass}
          />
        </Field>
        <div className="flex items-end">
          <button type="button" onClick={() => void derive()} disabled={busy} className={`${primaryButton} w-full`}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            {busy ? "Deriving…" : "Derive key"}
          </button>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        High iteration counts can take a few seconds on slower devices. The password and salt never leave your browser.
      </p>
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 lg:grid-cols-2">
        <OutputCard
          label={`Derived key — hex (${output?.keyLengthBytes ?? 0} bytes)`}
          value={output?.hex ?? ""}
          fileName="pbkdf2-key.hex.txt"
          placeholder="The derived key in hex appears here."
        />
        <OutputCard
          label="Derived key — Base64"
          value={output?.base64 ?? ""}
          fileName="pbkdf2-key.b64.txt"
          placeholder="The derived key in Base64 appears here."
        />
      </div>
    </div>
  );
}

const JWT_SAMPLE_HEADER = JSON.stringify({ alg: "HS256", typ: "JWT" }, null, 2);
const JWT_SAMPLE_PAYLOAD = JSON.stringify(
  {
    sub: "1234567890",
    name: "Ada Lovelace",
    iat: 1700000000,
    exp: 2051222400,
  },
  null,
  2
);
const JWT_SAMPLE_SECRET = "tooldrop-demo-secret";
const JWT_SAMPLE_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyMDUxMjIyNDAwfQ.nUYyxLJqeTyR5mLkDBxI9NMfQALNcdZu7rdeBVU04_s";

export function JwtEncoder() {
  const [header, setHeader] = useState("");
  const [payload, setPayload] = useState("");
  const [secret, setSecret] = useState("");
  const [algorithm, setAlgorithm] = useState<JwtAlgorithm>("HS256");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const encode = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await encodeJwt({
        headerJson: header,
        payloadJson: payload,
        secret,
        algorithm,
      });
      setToken(result.token);
    } catch (err) {
      setToken("");
      setError(err instanceof Error ? err.message : "Could not encode the JWT.");
    } finally {
      setBusy(false);
    }
  };

  const loadExample = () => {
    setHeader(JWT_SAMPLE_HEADER);
    setPayload(JWT_SAMPLE_PAYLOAD);
    setSecret(JWT_SAMPLE_SECRET);
    setAlgorithm("HS256");
    setToken("");
    setError(null);
  };

  const clear = () => {
    setHeader("");
    setPayload("");
    setSecret("");
    setToken("");
    setError(null);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Field
          id="jwt-encoder-header"
          label="Header JSON (optional)"
          hint="Leave blank for the default header using the selected algorithm and typ JWT."
        >
          <textarea
            id="jwt-encoder-header"
            value={header}
            onChange={(event) => setHeader(event.target.value)}
            placeholder={JWT_SAMPLE_HEADER}
            className={`${textareaClass} min-h-28`}
            spellCheck={false}
          />
        </Field>
        <Field id="jwt-encoder-payload" label="Payload JSON">
          <textarea
            id="jwt-encoder-payload"
            value={payload}
            onChange={(event) => setPayload(event.target.value)}
            placeholder={JWT_SAMPLE_PAYLOAD}
            className={`${textareaClass} min-h-28`}
            spellCheck={false}
          />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-end">
        <Field id="jwt-encoder-secret" label="Shared secret">
          <input
            id="jwt-encoder-secret"
            type="text"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            placeholder="Enter the HMAC signing secret"
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        <Field id="jwt-encoder-algorithm" label="Signing algorithm">
          <select
            id="jwt-encoder-algorithm"
            value={algorithm}
            onChange={(event) => setAlgorithm(event.target.value as JwtAlgorithm)}
            className={selectClass}
          >
            <option value="HS256">HS256</option>
            <option value="HS384">HS384</option>
            <option value="HS512">HS512</option>
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void encode()} disabled={busy} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {busy ? "Signing…" : "Encode and sign JWT"}
        </button>
        <button type="button" onClick={loadExample} className={secondaryButton}>
          Load example
        </button>
        <button type="button" onClick={clear} className={secondaryButton}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>

      {error && <ErrorAlert message={error} />}
      <OutputCard
        label="Signed JWT"
        value={token}
        fileName="token.jwt"
        mimeType="application/jwt"
        placeholder="Your signed compact JWT appears here."
      />
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        The header and payload stay readable to anyone. The secret only protects the signature, so never put private data in the payload.
      </p>
    </div>
  );
}

function JwtVerificationResult({ result }: { result: VerifyJwtResult }) {
  const tone = result.valid
    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
    : "border-[var(--danger)] bg-[var(--danger-soft)]";
  const titleTone = result.valid ? "text-[var(--accent-primary)]" : "text-[var(--danger)]";

  return (
    <div className={`min-w-0 rounded-2xl border p-4 ${tone}`}>
      <p className={`text-base font-semibold ${titleTone}`}>
        {result.valid ? "Token is valid" : "Token is not valid"}
      </p>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className={labelClass}>Signature</dt>
          <dd className="font-mono text-base text-[var(--text-primary)]">
            {result.signatureValid ? "Valid" : "Does not match secret"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className={labelClass}>Algorithm</dt>
          <dd className="font-mono text-base text-[var(--text-primary)]">{result.algorithm}</dd>
        </div>
        <div className="min-w-0">
          <dt className={labelClass}>Expires (exp)</dt>
          <dd className="break-all font-mono text-base text-[var(--text-primary)]">
            {result.expired ? "Expired" : result.expiresAt ?? "No exp claim"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className={labelClass}>Issued at (iat)</dt>
          <dd className="break-all font-mono text-base text-[var(--text-primary)]">
            {result.issuedAt ?? "No iat claim"}
          </dd>
        </div>
      </dl>
      {result.reasons.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-base text-[var(--text-primary)]">
          {result.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function JwtVerifier() {
  const [token, setToken] = useState("");
  const [secret, setSecret] = useState("");
  const [algorithm, setAlgorithm] = useState<"auto" | JwtAlgorithm>("auto");
  const [result, setResult] = useState<VerifyJwtResult | null>(null);
  const [decodedHeader, setDecodedHeader] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const verify = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    setDecodedHeader(null);
    try {
      const decoded = decodeJwt(token);
      setDecodedHeader(JSON.stringify(decoded.header, null, 2));
      const next = await verifyJwt(
        token,
        secret,
        algorithm === "auto" ? undefined : algorithm
      );
      setResult(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify the JWT.");
    } finally {
      setBusy(false);
    }
  };

  const loadExample = () => {
    setToken(JWT_SAMPLE_TOKEN);
    setSecret(JWT_SAMPLE_SECRET);
    setAlgorithm("auto");
    setResult(null);
    setDecodedHeader(null);
    setError(null);
  };

  const clear = () => {
    setToken("");
    setSecret("");
    setResult(null);
    setDecodedHeader(null);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <Field id="jwt-verifier-token" label="JWT to verify">
        <textarea
          id="jwt-verifier-token"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="Paste the three-part JWT here…"
          className={textareaClass}
          spellCheck={false}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-end">
        <Field id="jwt-verifier-secret" label="Shared secret">
          <input
            id="jwt-verifier-secret"
            type="text"
            value={secret}
            onChange={(event) => setSecret(event.target.value)}
            placeholder="Enter the secret used to sign the token"
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        <Field id="jwt-verifier-algorithm" label="Expected algorithm">
          <select
            id="jwt-verifier-algorithm"
            value={algorithm}
            onChange={(event) => setAlgorithm(event.target.value as "auto" | JwtAlgorithm)}
            className={selectClass}
          >
            <option value="auto">Match token</option>
            <option value="HS256">HS256</option>
            <option value="HS384">HS384</option>
            <option value="HS512">HS512</option>
          </select>
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void verify()} disabled={busy} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {busy ? "Verifying…" : "Verify JWT"}
        </button>
        <button type="button" onClick={loadExample} className={secondaryButton}>
          Load valid example
        </button>
        <button type="button" onClick={clear} className={secondaryButton}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>

      {error && <ErrorAlert message={error} />}
      {result && <JwtVerificationResult result={result} />}
      {decodedHeader && (
        <div className={cardClass}>
          <span className={labelClass}>Decoded header</span>
          <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all font-mono text-base leading-relaxed text-[var(--text-primary)]">
            {decodedHeader}
          </pre>
        </div>
      )}
      {!result && !error && (
        <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
          Paste a token and secret, then verify to see signature and claim checks.
        </div>
      )}
    </div>
  );
}

export function JwtSecretGenerator() {
  const [bytes, setBytes] = useState(32);
  const [format, setFormat] = useState<SecretFormat>("base64url");
  const [output, setOutput] = useState<{ value: string; bytes: number; bits: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setOutput(generateJwtSecret({ bytes, format }));
      setError(null);
    } catch (err) {
      setOutput(null);
      setError(err instanceof Error ? err.message : "Could not generate a secret.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="jwt-secret-bytes" className={labelClass}>
            Secret length: {bytes} bytes ({bytes * 8} bits)
          </label>
          <input
            id="jwt-secret-bytes"
            type="range"
            min={16}
            max={128}
            step={8}
            value={bytes}
            onChange={(event) => setBytes(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <Field id="jwt-secret-format" label="Output format">
          <select
            id="jwt-secret-format"
            value={format}
            onChange={(event) => setFormat(event.target.value as SecretFormat)}
            className={selectClass}
          >
            <option value="base64url">Base64url (recommended)</option>
            <option value="hex">Hexadecimal</option>
            <option value="base64">Standard Base64</option>
          </select>
        </Field>
      </div>

      <button type="button" onClick={generate} className={primaryButton}>
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Generate JWT secret
      </button>
      {error && <ErrorAlert message={error} />}
      <OutputCard
        label={output ? `JWT secret — ${output.bytes} bytes · ${output.bits} bits` : "JWT secret"}
        value={output?.value ?? ""}
        fileName="jwt-secret.txt"
        placeholder="The generated secret appears here."
      />
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Store this value in a secret manager or environment variable. Regenerating replaces the previous value.
      </p>
    </div>
  );
}

export function ApiKeyGenerator() {
  const [prefix, setPrefix] = useState("");
  const [bytes, setBytes] = useState(24);
  const [format, setFormat] = useState<"base64url" | "hex">("base64url");
  const [output, setOutput] = useState<{ value: string; prefix: string; randomPart: string; bits: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setOutput(generateApiKey({ prefix, bytes, format }));
      setError(null);
    } catch (err) {
      setOutput(null);
      setError(err instanceof Error ? err.message : "Could not generate an API key.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Field
          id="api-key-prefix"
          label="Prefix (optional)"
          hint="Up to 16 letters, numbers, hyphens or underscores; must start with a letter."
        >
          <input
            id="api-key-prefix"
            type="text"
            value={prefix}
            onChange={(event) => setPrefix(event.target.value)}
            placeholder="e.g. app"
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="api-key-bytes" className={labelClass}>
            Random bytes: {bytes} ({bytes * 8} bits)
          </label>
          <input
            id="api-key-bytes"
            type="range"
            min={16}
            max={64}
            step={8}
            value={bytes}
            onChange={(event) => setBytes(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <Field id="api-key-format" label="Output format">
          <select
            id="api-key-format"
            value={format}
            onChange={(event) => setFormat(event.target.value as "base64url" | "hex")}
            className={selectClass}
          >
            <option value="base64url">Base64url</option>
            <option value="hex">Hexadecimal</option>
          </select>
        </Field>
      </div>

      <button type="button" onClick={generate} className={primaryButton}>
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Generate API key
      </button>
      {error && <ErrorAlert message={error} />}
      <OutputCard
        label={output ? `API key — ${output.bits} random bits` : "API key"}
        value={output?.value ?? ""}
        fileName="api-key.txt"
        placeholder="The generated API key appears here."
      >
        {output && (
          <div className="mt-2 space-y-2">
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all font-mono text-base leading-relaxed text-[var(--text-primary)]">
              {output.value}
            </pre>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Prefix: {output.prefix || "(none)"} · Random part: {output.randomPart.length} characters
            </p>
          </div>
        )}
      </OutputCard>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Prefixes are labels only and add no entropy. Copy the key now; it is not stored anywhere.
      </p>
    </div>
  );
}

export function PemToDerConverter() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<{ label: string; base64: string; hex: string; byteLength: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const convert = () => {
    setError(null);
    try {
      const parsed = pemToDer(input);
      setResult({
        label: parsed.label,
        base64: parsed.base64,
        hex: parsed.hex,
        byteLength: parsed.bytes.length,
      });
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Could not convert the PEM block.");
    }
  };

  return (
    <div className="space-y-4">
      <Field id="pem-to-der-input" label="PEM block">
        <textarea
          id="pem-to-der-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={"-----BEGIN CERTIFICATE-----\nMIIB…\n-----END CERTIFICATE-----"}
          className={textareaClass}
          spellCheck={false}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={convert} className={primaryButton}>
          Convert PEM to DER
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setResult(null);
            setError(null);
          }}
          className={secondaryButton}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      {error && <ErrorAlert message={error} />}
      {result && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={labelClass}>Detected block label</span>
            <span className="rounded-full border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--accent-primary)]">
              {result.label}
            </span>
            <span className="text-base text-[var(--text-secondary)]">{result.byteLength} DER bytes</span>
          </div>
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        <OutputCard
          label="DER — Base64"
          value={result?.base64 ?? ""}
          fileName="converted.der.b64.txt"
          placeholder="Base64 DER appears here."
        />
        <OutputCard
          label="DER — hexadecimal"
          value={result?.hex ?? ""}
          fileName="converted.der.hex.txt"
          placeholder="Hexadecimal DER appears here."
        />
      </div>
    </div>
  );
}

export function DerToPemConverter() {
  const [input, setInput] = useState("");
  const [format, setFormat] = useState<"base64" | "hex">("base64");
  const [label, setLabel] = useState("CERTIFICATE");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const convert = () => {
    setError(null);
    try {
      setOutput(derToPem(input, { format, label }));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not convert the DER data.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="der-to-pem-format" label="Input format">
          <select
            id="der-to-pem-format"
            value={format}
            onChange={(event) => setFormat(event.target.value as "base64" | "hex")}
            className={selectClass}
          >
            <option value="base64">Base64 DER</option>
            <option value="hex">Hexadecimal DER</option>
          </select>
        </Field>
        <Field id="der-to-pem-label" label="PEM label" hint="Use CERTIFICATE, PUBLIC KEY, PRIVATE KEY or another matching label.">
          <input
            id="der-to-pem-label"
            type="text"
            list="pem-label-options"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
          <datalist id="pem-label-options">
            <option value="CERTIFICATE" />
            <option value="PUBLIC KEY" />
            <option value="PRIVATE KEY" />
            <option value="RSA PUBLIC KEY" />
            <option value="RSA PRIVATE KEY" />
            <option value="CERTIFICATE REQUEST" />
          </datalist>
        </Field>
      </div>
      <Field id="der-to-pem-input" label="DER data">
        <textarea
          id="der-to-pem-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={format === "hex" ? "Paste hexadecimal DER bytes…" : "Paste Base64 DER data…"}
          className={textareaClass}
          spellCheck={false}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={convert} className={primaryButton}>
          Convert DER to PEM
        </button>
        <button
          type="button"
          onClick={() => {
            setInput("");
            setOutput("");
            setError(null);
          }}
          className={secondaryButton}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      {error && <ErrorAlert message={error} />}
      <OutputCard
        label="PEM block"
        value={output}
        fileName="converted.pem"
        mimeType="application/x-pem-file"
        placeholder="The wrapped PEM block appears here."
      />
    </div>
  );
}

export function RsaKeyGenerator() {
  const [bits, setBits] = useState<2048 | 3072 | 4096>(2048);
  const [result, setResult] = useState<{ publicKeyPem: string; privateKeyPem: string; modulusLength: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const pair = await generateRsaKeyPair(bits);
      setResult(pair);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Could not generate an RSA key pair.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:items-end">
        <Field id="rsa-key-bits" label="Modulus size">
          <select
            id="rsa-key-bits"
            value={bits}
            onChange={(event) => setBits(Number(event.target.value) as 2048 | 3072 | 4096)}
            className={selectClass}
          >
            <option value={2048}>2048 bits</option>
            <option value={3072}>3072 bits</option>
            <option value={4096}>4096 bits (slower)</option>
          </select>
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void generate()} disabled={busy} className={primaryButton}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            {busy ? "Generating key pair…" : "Generate RSA key pair"}
          </button>
          {result && (
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setError(null);
              }}
              className={secondaryButton}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Clear keys
            </button>
          )}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Higher modulus sizes take longer to generate. Keys are created with the Web Crypto API and never leave your browser.
      </p>
      {error && <ErrorAlert message={error} />}
      {busy && (
        <div className={cardClass}>
          <p className="flex items-center gap-2 text-base text-[var(--text-secondary)]">
            <Lock className="size-4 animate-pulse" aria-hidden="true" />
            Generating a {bits}-bit RSA key pair. This can take a few seconds…
          </p>
        </div>
      )}
      {result && (
        <div className="grid gap-3 xl:grid-cols-2">
          <OutputCard
            label={`Public key — SPKI PEM (${result.modulusLength}-bit)`}
            value={result.publicKeyPem}
            fileName="public-key.pem"
            mimeType="application/x-pem-file"
            maxHeightClass="max-h-96"
          />
          <OutputCard
            label="Private key — PKCS#8 PEM"
            value={result.privateKeyPem}
            fileName="private-key.pem"
            mimeType="application/x-pem-file"
            maxHeightClass="max-h-96"
          />
        </div>
      )}
    </div>
  );
}

export function RsaEncryptDecrypt() {
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [plainText, setPlainText] = useState("");
  const [cipherText, setCipherText] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (next: "encrypt" | "decrypt") => {
    setMode(next);
    setOutput("");
    setError(null);
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      if (mode === "encrypt") {
        setOutput(await rsaEncryptText(plainText, publicKey));
      } else {
        setOutput(await rsaDecryptText(cipherText, privateKey));
      }
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "The RSA operation failed.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    if (mode === "encrypt") {
      setPublicKey("");
      setPlainText("");
    } else {
      setPrivateKey("");
      setCipherText("");
    }
    setOutput("");
    setError(null);
  };

  const modeButtonClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
      active
        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="RSA operation mode">
        <button type="button" aria-pressed={mode === "encrypt"} onClick={() => switchMode("encrypt")} className={modeButtonClass(mode === "encrypt")}>
          Encrypt
        </button>
        <button type="button" aria-pressed={mode === "decrypt"} onClick={() => switchMode("decrypt")} className={modeButtonClass(mode === "decrypt")}>
          Decrypt
        </button>
      </div>

      {mode === "encrypt" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Field id="rsa-public-key" label="Public key (SPKI PEM)">
            <textarea
              id="rsa-public-key"
              value={publicKey}
              onChange={(event) => setPublicKey(event.target.value)}
              placeholder={"-----BEGIN PUBLIC KEY-----\nMIIB…\n-----END PUBLIC KEY-----"}
              className={textareaClass}
              spellCheck={false}
            />
          </Field>
          <Field id="rsa-plain-text" label="Text to encrypt">
            <textarea
              id="rsa-plain-text"
              value={plainText}
              onChange={(event) => setPlainText(event.target.value)}
              placeholder="Enter a short secret to encrypt…"
              className={textareaClass}
              spellCheck={false}
            />
          </Field>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Field id="rsa-private-key" label="Private key (PKCS#8 PEM)">
            <textarea
              id="rsa-private-key"
              value={privateKey}
              onChange={(event) => setPrivateKey(event.target.value)}
              placeholder={"-----BEGIN PRIVATE KEY-----\nMIIE…\n-----END PRIVATE KEY-----"}
              className={textareaClass}
              spellCheck={false}
            />
          </Field>
          <Field id="rsa-cipher-text" label="Base64 ciphertext">
            <textarea
              id="rsa-cipher-text"
              value={cipherText}
              onChange={(event) => setCipherText(event.target.value)}
              placeholder="Paste Base64 ciphertext produced by the matching public key…"
              className={textareaClass}
              spellCheck={false}
            />
          </Field>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {busy ? "Working…" : mode === "encrypt" ? "Encrypt with RSA" : "Decrypt with RSA"}
        </button>
        <button type="button" onClick={clear} className={secondaryButton}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Uses RSA-OAEP with SHA-256. A 2048-bit key encrypts at most about 190 bytes; use AES for longer text.
      </p>
      {error && <ErrorAlert message={error} />}
      <OutputCard
        label={mode === "encrypt" ? "Encrypted ciphertext (Base64)" : "Decrypted plaintext"}
        value={output}
        fileName={mode === "encrypt" ? "ciphertext.txt" : "plaintext.txt"}
        placeholder={mode === "encrypt" ? "The Base64 ciphertext appears here." : "The decrypted text appears here."}
      />
    </div>
  );
}
