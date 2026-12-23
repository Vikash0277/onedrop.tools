"use client";

import { useEffect, useState } from "react";
import { Check, KeyRound, Lock, RefreshCw, ShieldCheck, Unlock } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  aesDecryptText,
  aesEncryptText,
  generateHmac,
  generatePassphrase,
  generateRandomPins,
  generateTotp,
  hashBcrypt,
  verifyBcrypt,
  type HmacAlgorithm,
} from "@/lib/engines/securityPhase2";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-36 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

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

export function PassphraseGenerator() {
  const [words, setWords] = useState(5);
  const [separator, setSeparator] = useState("-");
  const [capitalize, setCapitalize] = useState(true);
  const [includeNumber, setIncludeNumber] = useState(true);
  const [output, setOutput] = useState("");

  const generate = () => {
    setOutput(
      generatePassphrase({ words, separator, capitalize, includeNumber })
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="phrase-words" className={labelClass}>
            Words: {words}
          </label>
          <input
            id="phrase-words"
            type="range"
            min={3}
            max={12}
            value={words}
            onChange={(e) => setWords(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="phrase-sep" className={labelClass}>
            Separator
          </label>
          <select
            id="phrase-sep"
            value={separator}
            onChange={(e) => setSeparator(e.target.value)}
            className={selectClass}
          >
            <option value="-">Hyphen (-)</option>
            <option value=" ">Space ( )</option>
            <option value="_">Underscore (_)</option>
            <option value=".">Dot (.)</option>
          </select>
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Generate passphrase
        </button>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={capitalize}
            onChange={(e) => setCapitalize(e.target.checked)}
          />
          <span>Capitalize words</span>
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={includeNumber}
            onChange={(e) => setIncludeNumber(e.target.checked)}
          />
          <span>Include a 2-digit number</span>
        </label>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>Generated passphrase</span>
          <ResultActions
            value={output}
            fileName="passphrase.txt"
            mimeType="text/plain"
          />
        </div>
        <p className="mt-2 break-all font-mono text-base text-[var(--text-primary)]">
          {output || "Click Generate passphrase to create a memorable Diceware-style phrase."}
        </p>
      </div>
    </div>
  );
}

export function RandomPinGenerator() {
  const [length, setLength] = useState(6);
  const [count, setCount] = useState(5);
  const [avoidRepeats, setAvoidRepeats] = useState(true);
  const [pins, setPins] = useState<string[]>([]);

  const generate = () => {
    setPins(generateRandomPins({ length, count, avoidRepeats }));
  };

  const output = pins.join("\n");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5">
          <label htmlFor="pin-len" className={labelClass}>
            PIN length (3–16)
          </label>
          <input
            id="pin-len"
            type="number"
            min={3}
            max={16}
            value={length}
            onChange={(e) => setLength(Math.max(3, Math.min(16, Number(e.target.value) || 4)))}
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pin-count" className={labelClass}>
            How many PINs (1–50)
          </label>
          <input
            id="pin-count"
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className={inputClass}
          />
        </div>
        <button type="button" onClick={generate} className={primaryButton}>
          <KeyRound className="size-3.5" aria-hidden="true" />
          Generate PINs
        </button>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <input
          type="checkbox"
          checked={avoidRepeats}
          onChange={(e) => setAvoidRepeats(e.target.checked)}
        />
        <span>Avoid consecutive identical digits</span>
      </label>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="pin-output" className={labelClass}>
            Generated PINs
          </label>
          <ResultActions
            value={output}
            fileName="random-pins.txt"
            mimeType="text/plain"
          />
        </div>
        <textarea
          id="pin-output"
          readOnly
          value={output}
          placeholder="Click Generate PINs to create numeric codes…"
          className={textareaClass}
        />
      </div>
    </div>
  );
}

export function HmacGenerator() {
  const [message, setMessage] = useState("");
  const [secret, setSecret] = useState("");
  const [algorithm, setAlgorithm] = useState<HmacAlgorithm>("SHA-256");
  const [hex, setHex] = useState("");
  const [base64, setBase64] = useState("");
  const [error, setError] = useState<string | null>(null);

  const compute = async () => {
    try {
      const res = await generateHmac(message, secret, algorithm);
      setHex(res.hex);
      setBase64(res.base64);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not compute HMAC.");
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="hmac-secret" className={labelClass}>
            Secret key
          </label>
          <input
            id="hmac-secret"
            type="text"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Enter shared secret key…"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="hmac-algo" className={labelClass}>
            Algorithm
          </label>
          <select
            id="hmac-algo"
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value as HmacAlgorithm)}
            className={selectClass}
          >
            <option value="SHA-256">HMAC-SHA256</option>
            <option value="SHA-384">HMAC-SHA384</option>
            <option value="SHA-512">HMAC-SHA512</option>
            <option value="SHA-1">HMAC-SHA1</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="hmac-message" className={labelClass}>
          Message payload
        </label>
        <textarea
          id="hmac-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Paste webhook body or message to authenticate…"
          className={textareaClass}
        />
      </div>

      <button type="button" onClick={() => void compute()} className={primaryButton}>
        <ShieldCheck className="size-3.5" aria-hidden="true" />
        Compute HMAC
      </button>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>Hex digest</span>
            <ResultActions value={hex} fileName="hmac-hex.txt" mimeType="text/plain" />
          </div>
          <p className="mt-2 break-all font-mono text-sm text-[var(--text-primary)]">
            {hex || "—"}
          </p>
        </div>
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>Base64 digest</span>
            <ResultActions value={base64} fileName="hmac-base64.txt" mimeType="text/plain" />
          </div>
          <p className="mt-2 break-all font-mono text-sm text-[var(--text-primary)]">
            {base64 || "—"}
          </p>
        </div>
      </div>
    </div>
  );
}

export function BcryptGenerator() {
  const [plain, setPlain] = useState("");
  const [rounds, setRounds] = useState(10);
  const [hash, setHash] = useState("");
  const [verifyHash, setVerifyHash] = useState("");
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const next = await hashBcrypt(plain, rounds);
      setHash(next);
      setVerifyHash(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate bcrypt hash.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    try {
      const matched = await verifyBcrypt(plain, verifyHash);
      setVerifyResult(matched);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify bcrypt hash.");
      setVerifyResult(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="bcrypt-plain" className={labelClass}>
            Password or text
          </label>
          <input
            id="bcrypt-plain"
            type="text"
            value={plain}
            onChange={(e) => setPlain(e.target.value)}
            placeholder="Enter text to hash with bcrypt…"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="bcrypt-rounds" className={labelClass}>
            Cost factor (rounds): {rounds}
          </label>
          <input
            id="bcrypt-rounds"
            type="range"
            min={4}
            max={13}
            value={rounds}
            onChange={(e) => setRounds(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void generate()}
          disabled={busy}
          className={primaryButton}
        >
          {busy ? "Hashing…" : "Generate bcrypt hash"}
        </button>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>Bcrypt hash</span>
          <ResultActions value={hash} fileName="bcrypt-hash.txt" mimeType="text/plain" />
        </div>
        <p className="mt-2 break-all font-mono text-sm text-[var(--text-primary)]">
          {hash || "Generated $2b$ hash appears here."}
        </p>
      </div>

      <div className={`${cardClass} space-y-3`}>
        <label htmlFor="bcrypt-verify" className={labelClass}>
          Verify against an existing bcrypt hash
        </label>
        <input
          id="bcrypt-verify"
          type="text"
          value={verifyHash}
          onChange={(e) => {
            setVerifyHash(e.target.value);
            setVerifyResult(null);
          }}
          placeholder="Paste $2a$ / $2b$ hash to verify against the text above…"
          className={inputClass}
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void verify()}
            disabled={busy}
            className={secondaryButton}
          >
            <Check className="size-3.5" aria-hidden="true" />
            Verify match
          </button>
          {verifyResult !== null && (
            <span
              className={`text-xs font-medium ${
                verifyResult ? "text-[var(--accent-primary)]" : "text-[var(--danger)]"
              }`}
            >
              {verifyResult ? "Match confirmed" : "Does not match"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function AesEncryptDecryptText() {
  const [input, setInput] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const runEncrypt = async () => {
    setError(null);
    try {
      setOutput(await aesEncryptText(input, passphrase));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Encryption failed.");
    }
  };

  const runDecrypt = async () => {
    setError(null);
    try {
      setOutput(await aesDecryptText(input, passphrase));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decryption failed.");
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}

      <div className="space-y-1.5">
        <label htmlFor="aes-passphrase" className={labelClass}>
          Passphrase (PBKDF2 + AES-256-GCM)
        </label>
        <input
          id="aes-passphrase"
          type="password"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          placeholder="Enter encryption passphrase…"
          className={inputClass}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void runEncrypt()} className={primaryButton}>
          <Lock className="size-3.5" aria-hidden="true" />
          Encrypt text
        </button>
        <button type="button" onClick={() => void runDecrypt()} className={secondaryButton}>
          <Unlock className="size-3.5" aria-hidden="true" />
          Decrypt payload
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="aes-input" className={labelClass}>
            Plaintext or encrypted payload
          </label>
          <textarea
            id="aes-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste plaintext to encrypt, or aes256gcm:... payload to decrypt…"
            className={textareaClass}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="aes-output" className={labelClass}>
              Result
            </label>
            <ResultActions
              value={output}
              fileName="aes-output.txt"
              mimeType="text/plain"
            />
          </div>
          <textarea
            id="aes-output"
            readOnly
            value={output}
            placeholder="Encrypted or decrypted output appears here…"
            className={textareaClass}
          />
        </div>
      </div>
    </div>
  );
}

export function TotpCodeGenerator() {
  const [secret, setSecret] = useState("");
  const [period, setPeriod] = useState(30);
  const [digits, setDigits] = useState(6);
  const [code, setCode] = useState("");
  const [remaining, setRemaining] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const hasSecret = secret.trim().length > 0;
  const activeCode = hasSecret ? code : "";
  const activeError = hasSecret ? error : null;

  useEffect(() => {
    if (!hasSecret) {
      return;
    }

    let cancelled = false;
    const refresh = async () => {
      try {
        const res = await generateTotp(secret, Date.now(), period, digits);
        if (!cancelled) {
          setCode(res.code);
          setRemaining(res.remainingSeconds);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setCode("");
          setError(err instanceof Error ? err.message : "Invalid Base32 secret.");
        }
      }
    };

    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [hasSecret, secret, period, digits]);

  return (
    <div className="space-y-4">
      {activeError && <ErrorAlert message={activeError} />}

      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <div className="space-y-1.5 sm:col-span-1">
          <label htmlFor="totp-secret" className={labelClass}>
            Base32 secret key
          </label>
          <input
            id="totp-secret"
            type="text"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="e.g. JBSWY3DPEHPK3PXP"
            className={inputClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="totp-period" className={labelClass}>
            Interval (seconds)
          </label>
          <select
            id="totp-period"
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
            className={selectClass}
          >
            <option value={30}>30 seconds</option>
            <option value={60}>60 seconds</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="totp-digits" className={labelClass}>
            Code digits
          </label>
          <select
            id="totp-digits"
            value={digits}
            onChange={(e) => setDigits(Number(e.target.value))}
            className={selectClass}
          >
            <option value={6}>6 digits</option>
            <option value={8}>8 digits</option>
          </select>
        </div>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>
            {activeCode ? `Refreshes in ${remaining}s` : "Live 2FA code"}
          </span>
          <ResultActions value={activeCode} fileName="totp-code.txt" mimeType="text/plain" />
        </div>
        <p className="mt-2 font-mono text-3xl font-semibold tracking-widest text-[var(--text-primary)]">
          {activeCode || "------"}
        </p>
      </div>
    </div>
  );
}
