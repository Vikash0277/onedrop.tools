"use client";

import { useState } from "react";
import { Copy, Download, Eye, EyeOff, RefreshCw, ShieldCheck } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ErrorAlert } from "@/components/tools/Phase5Ui";
import {
  base64StringToBytes,
  bytesToBase64String,
  computeChecksums,
  decryptBytesWithPassword,
  encryptBytesWithPassword,
  generateSshKeyPair,
  textStegoDecode,
  textStegoEncode,
  verifyChecksum,
} from "@/lib/engines/phase33";
import {
  generateBackupCodes,
  generateUsernames,
  generateWifiPassword,
  sha1HexText,
} from "@/lib/engines/phase34";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass = "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton = "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const secondaryButton = "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function downloadBytes(bytes: Uint8Array, fileName: string, mime = "application/octet-stream") {
  const copy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([copy], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readFileBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

function OutputArea({ label, value, fileName, rows = 6 }: { label: string; value: string; fileName: string; rows?: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={labelClass}>{label}</span>
        <ResultActions value={value} fileName={fileName} />
      </div>
      <textarea readOnly value={value} rows={rows} className={textareaClass} aria-label={label} />
    </div>
  );
}

/* ── Checksum verifier ─────────────────────────────────────────────────── */

export function ChecksumVerifier() {
  const [result, setResult] = useState<{ md5: string; sha1: string; sha256: string; sha384: string; sha512: string; crc32: string; size: number } | null>(null);
  const [expected, setExpected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");

  const handleFile = async (file: File) => {
    setError(null);
    setResult(null);
    setFileName(file.name);
    try {
      setResult(await computeChecksums(await readFileBytes(file)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the file.");
    }
  };

  const cleanExpected = expected.trim().toLowerCase().replace(/^0x/, "");
  const matched = result && cleanExpected !== ""
    ? (["md5", "sha1", "sha256", "sha384", "sha512", "crc32"] as const).find((key) => verifyChecksum(cleanExpected, result[key]).matches)
    : undefined;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="checksum-file" className={labelClass}>Choose a file to hash</label>
        <input id="checksum-file" type="file" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleFile(file); }} className={inputClass} />
        <p className="text-xs text-[var(--text-muted)]">Files are read in your browser and never uploaded. Large files may take a moment.</p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="checksum-expected" className={labelClass}>Expected checksum (optional)</label>
        <input id="checksum-expected" value={expected} onChange={(event) => setExpected(event.target.value)} placeholder="Paste MD5, SHA-1, SHA-256, SHA-384, SHA-512 or CRC32" className={inputClass} />
        {result && cleanExpected !== "" && (
          <p className={`text-sm ${matched ? "text-[var(--accent-primary)]" : "text-[var(--danger)]"}`}>
            {matched ? `Matches the ${matched.toUpperCase()} checksum.` : "No algorithm matched the expected checksum."}
          </p>
        )}
      </div>
      {error && <ErrorAlert message={error} />}
      {result && (
        <div className={`${cardClass} space-y-3`}>
          <p className="text-sm text-[var(--text-secondary)]">{fileName} · {(result.size / 1024).toFixed(1)} KB</p>
          {(["md5", "sha1", "sha256", "sha384", "sha512", "crc32"] as const).map((key) => (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase text-[var(--text-secondary)]">{key}</span>
                <button type="button" onClick={() => void navigator.clipboard.writeText(result[key])} className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"><Copy className="h-3.5 w-3.5" />Copy</button>
              </div>
              <code className="block break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]">{result[key]}</code>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── File encryption / decryption ──────────────────────────────────────── */

export function FileEncryptor() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setError(null);
    setStatus("");
    if (!file) { setError("Choose a file to encrypt."); return; }
    if (password.length < 6) { setError("Use a password with at least 6 characters."); return; }
    setBusy(true);
    try {
      const encrypted = await encryptBytesWithPassword(await readFileBytes(file), password);
      downloadBytes(encrypted, `${file.name}.tdf`, "application/octet-stream");
      setStatus(`Encrypted ${file.name} (${(file.size / 1024).toFixed(1)} KB) with AES-256-GCM and PBKDF2. Download started.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not encrypt the file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="encrypt-file" className={labelClass}>File to encrypt</label>
        <input id="encrypt-file" type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className={inputClass} />
      </div>
      <PasswordField id="encrypt-password" label="Password (min 6 characters)" value={password} onChange={setPassword} show={show} setShow={setShow} />
      <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}><ShieldCheck className="h-4 w-4" />{busy ? "Encrypting…" : "Encrypt and download"}</button>
      {error && <ErrorAlert message={error} />}
      {status && <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]">{status}</p>}
      <p className="text-xs text-[var(--text-muted)]">Encryption happens locally with the Web Crypto API. You need the same password to decrypt the .tdf file. There is no password recovery.</p>
    </div>
  );
}

export function FileDecryptor() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setError(null);
    setStatus("");
    if (!file) { setError("Choose a .tdf file to decrypt."); return; }
    if (!password) { setError("Enter the password used for encryption."); return; }
    setBusy(true);
    try {
      const plain = await decryptBytesWithPassword(await readFileBytes(file), password);
      const name = file.name.replace(/\.tdf$/i, "") || "decrypted-file";
      downloadBytes(plain, name);
      setStatus(`Decrypted ${file.name} (${(plain.length / 1024).toFixed(1)} KB). Download started as ${name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decrypt the file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="decrypt-file" className={labelClass}>Encrypted .tdf file</label>
        <input id="decrypt-file" type="file" accept=".tdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className={inputClass} />
      </div>
      <PasswordField id="decrypt-password" label="Password" value={password} onChange={setPassword} show={show} setShow={setShow} />
      <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}><ShieldCheck className="h-4 w-4" />{busy ? "Decrypting…" : "Decrypt and download"}</button>
      {error && <ErrorAlert message={error} />}
      {status && <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]">{status}</p>}
      <p className="text-xs text-[var(--text-muted)]">Only files encrypted by the ToolDrop file encryptor (.tdf) are supported. Decryption is local; nothing is uploaded.</p>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, show, setShow }: { id: string; label: string; value: string; onChange: (v: string) => void; show: boolean; setShow: (v: boolean) => void }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="flex gap-2">
        <input id={id} type={show ? "text" : "password"} value={value} onChange={(event) => onChange(event.target.value)} autoComplete="new-password" className={inputClass} />
        <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className={secondaryButton}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
      </div>
    </div>
  );
}

/* ── Secure note ───────────────────────────────────────────────────────── */

const NOTE_PREFIX = "TDFNOTE1:";

export function SecureNoteEncryptor() {
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [text, setText] = useState("");
  const [password, setPassword] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setError(null);
    setOutput("");
    if (!text.trim()) { setError("Enter the note text."); return; }
    if (!password) { setError("Enter a password."); return; }
    setBusy(true);
    try {
      if (mode === "encrypt") {
        if (password.length < 6) throw new Error("Use a password with at least 6 characters.");
        const bytes = await encryptBytesWithPassword(new TextEncoder().encode(text), password);
        setOutput(NOTE_PREFIX + bytesToBase64String(bytes));
      } else {
        const raw = text.trim();
        if (!raw.startsWith(NOTE_PREFIX)) throw new Error("Paste a note that starts with TDFNOTE1:.");
        const bytes = base64StringToBytes(raw.slice(NOTE_PREFIX.length));
        const plain = await decryptBytesWithPassword(bytes, password);
        setOutput(new TextDecoder().decode(plain));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process the note.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { setMode("encrypt"); setOutput(""); setError(null); }} className={mode === "encrypt" ? primaryButton : secondaryButton}>Encrypt note</button>
        <button type="button" onClick={() => { setMode("decrypt"); setOutput(""); setError(null); }} className={mode === "decrypt" ? primaryButton : secondaryButton}>Decrypt note</button>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="secure-note-input" className={labelClass}>{mode === "encrypt" ? "Note text" : "Encrypted note (TDFNOTE1:…)"}</label>
        <textarea id="secure-note-input" rows={6} value={text} onChange={(event) => setText(event.target.value)} placeholder={mode === "encrypt" ? "Write a private note…" : "TDFNOTE1:…"} className={textareaClass} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="secure-note-password" className={labelClass}>Password</label>
        <input id="secure-note-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className={inputClass} />
      </div>
      <button type="button" onClick={() => void run()} disabled={busy} className={primaryButton}><ShieldCheck className="h-4 w-4" />{busy ? "Working…" : mode === "encrypt" ? "Encrypt note" : "Decrypt note"}</button>
      {error && <ErrorAlert message={error} />}
      {output && <OutputArea label={mode === "encrypt" ? "Encrypted note" : "Decrypted note"} value={output} fileName={mode === "encrypt" ? "secure-note.txt" : "decrypted-note.txt"} rows={6} />}
    </div>
  );
}

/* ── Image steganography ───────────────────────────────────────────────── */

export function ImageSteganographyEncoder() {
  const [image, setImage] = useState<{ url: string; width: number; height: number; imageData: ImageData } | null>(null);
  const [secret, setSecret] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [info, setInfo] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadImage = (file: File) => {
    setError(null);
    setOutputUrl("");
    setInfo("");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) { setError("Your browser could not read this image."); return; }
      ctx.drawImage(img, 0, 0);
      setImage({ url, width: img.naturalWidth, height: img.naturalHeight, imageData: ctx.getImageData(0, 0, img.naturalWidth, img.naturalHeight) });
    };
    img.onerror = () => setError("Could not load this image file.");
    img.src = url;
  };

  const capacity = image ? Math.floor((image.width * image.height * 3) / 8) - 4 : 0;

  const encode = () => {
    setError(null);
    setOutputUrl("");
    setInfo("");
    if (!image) { setError("Choose a PNG or JPG cover image first."); return; }
    if (!secret) { setError("Enter a secret message to hide."); return; }
    try {
      const payload = new TextEncoder().encode(secret);
      if (payload.length + 4 > capacity) throw new Error(`Message is too long. This image can hold about ${capacity - 4} bytes.`);
      const pixels = new Uint8ClampedArray(image.imageData.data);
      const bytes = new Uint8Array(4 + payload.length);
      new DataView(bytes.buffer).setUint32(0, payload.length);
      bytes.set(payload, 4);
      let bitIndex = 0;
      const totalBits = bytes.length * 8;
      for (let i = 0; i < pixels.length && bitIndex < totalBits; i += 4) {
        for (let channel = 0; channel < 3 && bitIndex < totalBits; channel += 1) {
          const bit = (bytes[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1;
          pixels[i + channel] = (pixels[i + channel] & 0xfe) | bit;
          bitIndex += 1;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not available in this browser.");
      ctx.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
      const url = canvas.toDataURL("image/png");
      setOutputUrl(url);
      setInfo(`Hidden ${payload.length} bytes in a ${image.width}×${image.height} PNG. Download the PNG without re-compressing it.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not encode the image.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="stego-image" className={labelClass}>Cover image (PNG or JPG)</label>
        <input id="stego-image" type="file" accept="image/png,image/jpeg" onChange={(event) => { const file = event.target.files?.[0]; if (file) loadImage(file); }} className={inputClass} />
        {image && <p className="text-xs text-[var(--text-muted)]">{image.width} × {image.height} px · capacity about {Math.max(0, capacity - 4)} bytes</p>}
      </div>
      <div className="space-y-1.5">
        <label htmlFor="stego-secret" className={labelClass}>Secret message</label>
        <textarea id="stego-secret" rows={4} value={secret} onChange={(event) => setSecret(event.target.value)} placeholder="Type the private message to embed…" className={textareaClass} />
      </div>
      <button type="button" onClick={encode} className={primaryButton}><ShieldCheck className="h-4 w-4" />Encode into PNG</button>
      {error && <ErrorAlert message={error} />}
      {info && <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]">{info}</p>}
      {outputUrl && (
        <div className={cardClass}>
          <p className="mb-2 text-sm text-[var(--text-secondary)]">Encoded image preview</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outputUrl} alt="Encoded steganography output" className="max-h-72 rounded-xl border border-[var(--border-subtle)]" />
          <div className="mt-3 flex gap-2">
            <a href={outputUrl} download="stego-output.png" className={primaryButton}><Download className="h-4 w-4" />Download PNG</a>
          </div>
        </div>
      )}
      <p className="text-xs text-[var(--text-muted)]">This uses least-significant-bit encoding in the RGB channels. It is a simple privacy trick for sharing PNGs, not strong encryption; use the secure note encryptor for sensitive text.</p>
    </div>
  );
}

/* ── PGP key generator ─────────────────────────────────────────────────── */

export function PgpKeyGenerator() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setError(null);
    setPublicKey("");
    setPrivateKey("");
    if (!name.trim() || !email.trim()) { setError("Enter a name and email address for the key user ID."); return; }
    if (!passphrase.trim()) { setError("Enter a passphrase to protect the private key."); return; }
    setBusy(true);
    try {
      const openpgp = await import("openpgp");
      const key = await openpgp.generateKey({
        userIDs: [{ name: name.trim(), email: email.trim() }],
        passphrase,
        type: "ecc",
        curve: "curve25519Legacy",
        format: "armored",
      });
      setPublicKey(key.publicKey);
      setPrivateKey(key.privateKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the PGP key.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="pgp-name" className={labelClass}>Name</label>
          <input id="pgp-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Asha Sharma" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pgp-email" className={labelClass}>Email</label>
          <input id="pgp-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="asha@example.com" className={inputClass} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="pgp-passphrase" className={labelClass}>Passphrase</label>
        <input id="pgp-passphrase" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} autoComplete="new-password" className={inputClass} />
      </div>
      <button type="button" onClick={() => void generate()} disabled={busy} className={primaryButton}><ShieldCheck className="h-4 w-4" />{busy ? "Generating key…" : "Generate PGP key pair"}</button>
      {error && <ErrorAlert message={error} />}
      {publicKey && <OutputArea label="Public key (share freely)" value={publicKey} fileName="public-key.asc" rows={7} />}
      {privateKey && <OutputArea label="Private key (keep secret)" value={privateKey} fileName="private-key.asc" rows={8} />}
      <p className="text-xs text-[var(--text-muted)]">The OpenPGP key pair is generated with OpenPGP.js entirely in your browser. Store the private key and passphrase safely; losing them means you cannot decrypt messages.</p>
    </div>
  );
}

/* ── SHA-1 ─────────────────────────────────────────────────────────────── */

export function Sha1Generator() {
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setError(null);
    try {
      if (!text) throw new Error("Enter some text to hash.");
      setOutput(await sha1HexText(text));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Could not hash the text.");
    }
  };
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="sha1-text" className={labelClass}>Text to hash</label>
        <textarea id="sha1-text" rows={6} value={text} onChange={(event) => setText(event.target.value)} placeholder="Type or paste text…" className={textareaClass} />
      </div>
      <button type="button" onClick={() => void run()} className={primaryButton}>Generate SHA-1</button>
      {error && <ErrorAlert message={error} />}
      {output && <OutputArea label="SHA-1 hash (40 hex characters)" value={output} fileName="sha1-hash.txt" rows={2} />}
      <p className="text-xs text-[var(--text-muted)]">SHA-1 is provided for compatibility and checksums only. Use SHA-256 or stronger for security-sensitive work.</p>
    </div>
  );
}

/* ── SSH key generator ─────────────────────────────────────────────────── */

export function SshKeyGeneratorLite() {
  const [comment, setComment] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [privateKey, setPrivateKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setError(null);
    setBusy(true);
    try {
      const key = await generateSshKeyPair(comment);
      setPublicKey(key.publicKey);
      setPrivateKey(key.privateKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate the SSH key.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="ssh-comment" className={labelClass}>Comment (optional)</label>
        <input id="ssh-comment" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="you@example.com" className={inputClass} />
      </div>
      <button type="button" onClick={() => void generate()} disabled={busy} className={primaryButton}><ShieldCheck className="h-4 w-4" />{busy ? "Generating 2048-bit RSA key…" : "Generate SSH key pair"}</button>
      {error && <ErrorAlert message={error} />}
      {publicKey && <OutputArea label="Public key (authorized_keys format)" value={publicKey} fileName="id_rsa.pub" rows={3} />}
      {privateKey && <OutputArea label="Private key (PKCS#8 PEM)" value={privateKey} fileName="id_rsa" rows={9} />}
      <p className="text-xs text-[var(--text-muted)]">Keys are generated with the Web Crypto API in your browser and never leave your device. Review before pasting a private key anywhere.</p>
    </div>
  );
}

/* ── Text steganography ────────────────────────────────────────────────── */

export function TextSteganography() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [cover, setCover] = useState("This looks like an ordinary sentence.");
  const [secret, setSecret] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    setError(null);
    setOutput("");
    try {
      if (mode === "encode") {
        if (!cover.trim()) throw new Error("Enter cover text first.");
        if (!secret.trim()) throw new Error("Enter a secret message to hide.");
        setOutput(textStegoEncode(cover, secret));
      } else {
        if (!input.trim()) throw new Error("Paste text containing hidden zero-width characters.");
        setOutput(textStegoDecode(input));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process the text.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { setMode("encode"); setOutput(""); setError(null); }} className={mode === "encode" ? primaryButton : secondaryButton}>Hide message</button>
        <button type="button" onClick={() => { setMode("decode"); setOutput(""); setError(null); }} className={mode === "decode" ? primaryButton : secondaryButton}>Reveal message</button>
      </div>
      {mode === "encode" ? (
        <>
          <div className="space-y-1.5">
            <label htmlFor="stego-cover" className={labelClass}>Cover text</label>
            <textarea id="stego-cover" rows={3} value={cover} onChange={(event) => setCover(event.target.value)} className={textareaClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="stego-secret" className={labelClass}>Secret message</label>
            <textarea id="stego-secret" rows={3} value={secret} onChange={(event) => setSecret(event.target.value)} placeholder="Hidden text…" className={textareaClass} />
          </div>
        </>
      ) : (
        <div className="space-y-1.5">
          <label htmlFor="stego-decode-input" className={labelClass}>Text with hidden zero-width characters</label>
          <textarea id="stego-decode-input" rows={6} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Paste the cover text here…" className={textareaClass} />
        </div>
      )}
      <button type="button" onClick={run} className={primaryButton}>{mode === "encode" ? "Hide message" : "Reveal message"}</button>
      {error && <ErrorAlert message={error} />}
      {output && <OutputArea label={mode === "encode" ? "Text with hidden message (zero-width characters)" : "Revealed message"} value={output} fileName="text-steganography.txt" rows={5} />}
      <p className="text-xs text-[var(--text-muted)]">Messages are encoded as zero-width space and zero-width non-joiner characters. Some apps may strip them; send as plain text or in a file.</p>
    </div>
  );
}

/* ── Backup codes, usernames, WiFi passwords ───────────────────────────── */

export function TwoFactorBackupCodesGenerator() {
  const [count, setCount] = useState("10");
  const [length, setLength] = useState("10");
  const [groups, setGroups] = useState("2");
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const generate = () => {
    setError(null);
    try {
      setCodes(generateBackupCodes({ count: Number(count), length: Number(length), groups: Number(groups) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate backup codes.");
    }
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="backup-count" className={labelClass}>Number of codes (4–50)</label><input id="backup-count" type="number" min={4} max={50} value={count} onChange={(event) => setCount(event.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="backup-length" className={labelClass}>Characters per code (6–24)</label><input id="backup-length" type="number" min={6} max={24} value={length} onChange={(event) => setLength(event.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="backup-groups" className={labelClass}>Groups (1–5)</label><input id="backup-groups" type="number" min={1} max={5} value={groups} onChange={(event) => setGroups(event.target.value)} className={inputClass} /></div>
      </div>
      <button type="button" onClick={generate} className={primaryButton}><RefreshCw className="h-4 w-4" />Generate backup codes</button>
      {error && <ErrorAlert message={error} />}
      {codes.length > 0 && <OutputArea label="Backup codes — store offline and use each once" value={codes.join("\n")} fileName="backup-codes.txt" rows={Math.min(12, codes.length)} />}
      <p className="text-xs text-[var(--text-muted)]">Codes use a cryptographically secure random source in your browser. Print or save them somewhere safe; they are not uploaded.</p>
    </div>
  );
}

export function UsernameGenerator() {
  const [base, setBase] = useState("");
  const [includeYear, setIncludeYear] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [count, setCount] = useState("10");
  const [names, setNames] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const generate = () => {
    setError(null);
    try {
      setNames(generateUsernames({ base, includeYear, includeNumbers, count: Number(count) }));
    } catch (err) {
      setNames([]);
      setError(err instanceof Error ? err.message : "Could not generate usernames.");
    }
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="username-base" className={labelClass}>Name or keyword</label><input id="username-base" value={base} onChange={(event) => setBase(event.target.value)} placeholder="rohan" className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="username-count" className={labelClass}>How many (1–30)</label><input id="username-count" type="number" min={1} max={30} value={count} onChange={(event) => setCount(event.target.value)} className={inputClass} /></div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-[var(--text-primary)]">
        <label className="flex items-center gap-2"><input type="checkbox" checked={includeYear} onChange={(event) => setIncludeYear(event.target.checked)} className="size-4 accent-[var(--accent-primary)]" />Include a year</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={includeNumbers} onChange={(event) => setIncludeNumbers(event.target.checked)} className="size-4 accent-[var(--accent-primary)]" />Include random digits</label>
      </div>
      <button type="button" onClick={generate} className={primaryButton}><RefreshCw className="h-4 w-4" />Generate usernames</button>
      {error && <ErrorAlert message={error} />}
      {names.length > 0 && <OutputArea label="Username ideas" value={names.join("\n")} fileName="username-ideas.txt" rows={Math.min(12, names.length)} />}
    </div>
  );
}

export function WifiPasswordGenerator() {
  const [length, setLength] = useState("16");
  const [symbols, setSymbols] = useState(true);
  const [ambiguous, setAmbiguous] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const generate = () => {
    setError(null);
    try {
      setPassword(generateWifiPassword({ length: Number(length), symbols, ambiguous }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a password.");
    }
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="wifi-length" className={labelClass}>Length (8–64)</label><input id="wifi-length" type="number" min={8} max={64} value={length} onChange={(event) => setLength(event.target.value)} className={inputClass} /></div>
        <div className="flex flex-col justify-end gap-2 text-sm text-[var(--text-primary)]">
          <label className="flex items-center gap-2"><input type="checkbox" checked={symbols} onChange={(event) => setSymbols(event.target.checked)} className="size-4 accent-[var(--accent-primary)]" />Include symbols</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={ambiguous} onChange={(event) => setAmbiguous(event.target.checked)} className="size-4 accent-[var(--accent-primary)]" />Allow look-alike characters (I, l, 1, O, 0)</label>
        </div>
      </div>
      <button type="button" onClick={generate} className={primaryButton}><RefreshCw className="h-4 w-4" />Generate WiFi password</button>
      {error && <ErrorAlert message={error} />}
      {password && <OutputArea label="WiFi password" value={password} fileName="wifi-password.txt" rows={2} />}
      <p className="text-xs text-[var(--text-muted)]">Use at least 12 characters with WPA2 or WPA3. Passwords are generated locally and never stored.</p>
    </div>
  );
}
