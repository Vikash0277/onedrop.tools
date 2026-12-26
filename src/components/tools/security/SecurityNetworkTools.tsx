"use client";

import { useMemo, useState } from "react";
import QRCode from "qrcode";
import { QrCode, RefreshCw, RotateCcw, Search } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { downloadBlob } from "@/lib/image";
import {
  base32Encode,
  base64ToBytes,
  buildOtpauthUri,
  bytesToBase64,
  bytesToHex,
  calculateSubnet,
  caesarBruteForce,
  caesarCipher,
  certificateSha256Fingerprint,
  certificateValidity,
  COMMON_PORTS,
  compressIpv6,
  decodeCertificate,
  expandIpv6,
  formatSubnetReport,
  generateMacAddress,
  generateTotpSecret,
  hexToBytes,
  searchPorts,
  validateBase32,
  vigenereCipher,
  type CertificateInfo,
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

const modeButtonClass = (active: boolean) =>
  `inline-flex items-center justify-center rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
    active
      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
  }`;

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toUTCString();
}

export function Ipv4SubnetCalculator() {
  const [input, setInput] = useState("192.168.1.10/24");
  const state = useMemo(() => {
    if (!input.trim()) return { result: null, error: null };
    try {
      return { result: calculateSubnet(input), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : "Could not calculate this subnet.",
      };
    }
  }, [input]);

  const result = state.result;
  const report = result ? formatSubnetReport(result) : "";
  const rows = result
    ? [
        ["IP address", result.ip],
        ["Prefix length", `/${result.prefix}`],
        ["Subnet mask", result.mask],
        ["Wildcard mask", result.wildcard],
        ["Network address", result.network],
        ["Broadcast address", result.broadcast],
        ["First usable host", result.firstHost],
        ["Last usable host", result.lastHost],
        ["Total addresses", String(result.totalAddresses)],
        ["Usable hosts", String(result.usableHosts)],
      ]
    : [];

  return (
    <div className="space-y-4">
      <Field
        id="ipv4-subnet-input"
        label="IPv4 address with CIDR prefix"
        hint="Example: 192.168.1.10/24. If you omit /prefix, /24 is assumed."
      >
        <input
          id="ipv4-subnet-input"
          type="text"
          inputMode="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="192.168.1.10/24"
          className={inputClass}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(state.error)}
        />
      </Field>
      {state.error && <ErrorAlert message={state.error} />}
      {result && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map(([label, value]) => (
              <div key={label} className={cardClass}>
                <dt className={labelClass}>{label}</dt>
                <dd className="mt-1 break-all font-mono text-base font-medium text-[var(--text-primary)]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <OutputCard
            label="Subnet report"
            value={report}
            fileName="ipv4-subnet-report.txt"
            maxHeightClass="max-h-60"
          />
        </>
      )}
      {!result && !state.error && (
        <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
          Enter an IPv4 address to calculate its subnet details.
        </div>
      )}
    </div>
  );
}

export function Ipv6ExpandCompress() {
  const [input, setInput] = useState("2001:db8::1");
  const state = useMemo(() => {
    if (!input.trim()) return { expanded: "", compressed: "", error: null };
    try {
      return { expanded: expandIpv6(input), compressed: compressIpv6(input), error: null };
    } catch (err) {
      return {
        expanded: "",
        compressed: "",
        error: err instanceof Error ? err.message : "Could not parse this IPv6 address.",
      };
    }
  }, [input]);

  return (
    <div className="space-y-4">
      <Field
        id="ipv6-input"
        label="IPv6 address"
        hint="Accepts :: shorthand and embedded IPv4 notation such as ::ffff:192.0.2.1."
      >
        <input
          id="ipv6-input"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="2001:db8::1"
          className={inputClass}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(state.error)}
        />
      </Field>
      {state.error && <ErrorAlert message={state.error} />}
      <div className="grid gap-3 lg:grid-cols-2">
        <OutputCard
          label="Expanded form — eight full groups"
          value={state.expanded}
          fileName="ipv6-expanded.txt"
          placeholder="The expanded IPv6 address appears here."
        />
        <OutputCard
          label="Compressed form — RFC 5952"
          value={state.compressed}
          fileName="ipv6-compressed.txt"
          placeholder="The compressed IPv6 address appears here."
        />
      </div>
      {!state.expanded && !state.error && (
        <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
          Enter an IPv6 address to see its expanded and compressed forms.
        </div>
      )}
    </div>
  );
}

export function MacAddressGenerator() {
  const [separator, setSeparator] = useState<":" | "-">(":");
  const [uppercase, setUppercase] = useState(true);
  const [count, setCount] = useState(1);
  const [addresses, setAddresses] = useState<string[]>([]);

  const generate = () => {
    const safeCount = Math.min(20, Math.max(1, Math.trunc(count) || 1));
    setAddresses(
      Array.from({ length: safeCount }, () => generateMacAddress({ separator, uppercase }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 sm:items-end">
        <Field id="mac-separator" label="Separator">
          <select
            id="mac-separator"
            value={separator}
            onChange={(event) => setSeparator(event.target.value as ":" | "-")}
            className={selectClass}
          >
            <option value=":">Colon (:)</option>
            <option value="-">Hyphen (-)</option>
          </select>
        </Field>
        <Field id="mac-count" label="Number of addresses (1–20)">
          <input
            id="mac-count"
            type="number"
            min={1}
            max={20}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
            className={inputClass}
          />
        </Field>
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Generate MAC addresses
        </button>
      </div>
      <label className="inline-flex items-center gap-2 text-base text-[var(--text-secondary)]">
        <input
          type="checkbox"
          checked={uppercase}
          onChange={(event) => setUppercase(event.target.checked)}
        />
        <span>Uppercase hex letters</span>
      </label>
      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Generated MAC addresses</span>
          <ResultActions value={addresses.join("\n")} fileName="mac-addresses.txt" />
        </div>
        {addresses.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {addresses.map((address) => (
              <li key={address} className="break-all font-mono text-base text-[var(--text-primary)]">
                {address}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-base text-[var(--text-muted)]">
            Click Generate MAC addresses to create random locally administered addresses.
          </p>
        )}
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Every address has the locally administered bit set, so it is suitable for tests and labs rather than pretending to be a vendor device.
      </p>
    </div>
  );
}

interface CertificateReport {
  info: CertificateInfo;
  fingerprint: string;
  validity: ReturnType<typeof certificateValidity>;
}

export function X509CertificateDecoder() {
  const [input, setInput] = useState("");
  const [report, setReport] = useState<CertificateReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const decode = async () => {
    setBusy(true);
    setError(null);
    try {
      const info = decodeCertificate(input);
      const fingerprint = await certificateSha256Fingerprint(input);
      const validity = certificateValidity(info);
      setReport({ info, fingerprint, validity });
    } catch (err) {
      setReport(null);
      setError(err instanceof Error ? err.message : "Could not decode this certificate.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setInput("");
    setReport(null);
    setError(null);
  };

  const reportText = report
    ? [
        `Subject: ${report.info.subject}`,
        `Issuer: ${report.info.issuer}`,
        `Serial number: ${report.info.serialNumber}`,
        `Version: ${report.info.version}`,
        `Signature algorithm: ${report.info.signatureAlgorithm}`,
        `Public key: ${report.info.publicKeySummary}`,
        `Not before: ${report.info.notBefore}`,
        `Not after: ${report.info.notAfter}`,
        `Validity: ${report.validity.label}`,
        `Certificate authority: ${report.info.isCA === null ? "Not specified" : report.info.isCA ? "Yes" : "No"}`,
        `Self-signed: ${report.info.selfSigned ? "Yes" : "No"}`,
        `Subject alternative names: ${report.info.subjectAltNames.length > 0 ? report.info.subjectAltNames.join(", ") : "None"}`,
        `SHA-256 fingerprint: ${report.fingerprint}`,
      ].join("\n")
    : "";

  const validityTone =
    report?.validity.status === "valid"
      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
      : "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]";

  return (
    <div className="space-y-4">
      <Field
        id="x509-input"
        label="PEM or DER certificate"
        hint="Paste a BEGIN CERTIFICATE block, Base64 DER or hexadecimal DER. The decoder parses fields but does not verify the chain of trust."
      >
        <textarea
          id="x509-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={"-----BEGIN CERTIFICATE-----\nMIIB…\n-----END CERTIFICATE-----"}
          className={`${textareaClass} min-h-44`}
          spellCheck={false}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void decode()} disabled={busy} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {busy ? "Decoding…" : "Decode certificate"}
        </button>
        <button type="button" onClick={clear} className={secondaryButton}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      {error && <ErrorAlert message={error} />}

      {report ? (
        <div className="space-y-3">
          <div className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <span className={labelClass}>Subject</span>
                <p className="mt-1 break-all text-base font-medium text-[var(--text-primary)]">
                  {report.info.subject}
                </p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${validityTone}`}>
                {report.validity.label}
              </span>
            </div>
          </div>

          <dl className="grid gap-3 md:grid-cols-2">
            {[
              ["Issuer", report.info.issuer],
              ["Serial number", report.info.serialNumber],
              ["Version", `v${report.info.version}`],
              ["Signature algorithm", `${report.info.signatureAlgorithm} (${report.info.signatureAlgorithmOid})`],
              ["Public key", report.info.publicKeySummary],
              ["Certificate authority", report.info.isCA === null ? "Not specified" : report.info.isCA ? "Yes (CA)" : "No (end entity)"],
              ["Self-signed", report.info.selfSigned ? "Yes" : "No"],
              ["Signature size", `${report.info.signatureBytes} bytes`],
              ["Not before", `${formatDateTime(report.info.notBefore)} (${report.info.notBefore})`],
              ["Not after", `${formatDateTime(report.info.notAfter)} (${report.info.notAfter})`],
            ].map(([label, value]) => (
              <div key={label} className={cardClass}>
                <dt className={labelClass}>{label}</dt>
                <dd className="mt-1 break-all text-base text-[var(--text-primary)]">{value}</dd>
              </div>
            ))}
          </dl>

          <div className={cardClass}>
            <span className={labelClass}>Subject alternative names</span>
            {report.info.subjectAltNames.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {report.info.subjectAltNames.map((name) => (
                  <li
                    key={name}
                    className="break-all rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 font-mono text-base text-[var(--text-primary)]"
                  >
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-base text-[var(--text-muted)]">None listed</p>
            )}
          </div>

          <div className={cardClass}>
            <span className={labelClass}>SHA-256 fingerprint</span>
            <p className="mt-1 break-all font-mono text-base text-[var(--text-primary)]">
              {report.fingerprint}
            </p>
          </div>

          <OutputCard
            label="Decoded certificate report"
            value={reportText}
            fileName="certificate-report.txt"
            maxHeightClass="max-h-72"
          />
        </div>
      ) : (
        !error && (
          <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
            Paste a certificate and decode it to inspect subject, issuer, validity, SANs, public key and fingerprint.
          </div>
        )
      )}
    </div>
  );
}

export function TotpSecretGenerator() {
  const [issuer, setIssuer] = useState("");
  const [account, setAccount] = useState("");
  const [bytes, setBytes] = useState(20);
  const [result, setResult] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = () => {
    try {
      setResult(generateTotpSecret({ bytes, issuer, account }));
      setError(null);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Could not generate a TOTP secret.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="totp-secret-issuer" label="Issuer (optional)">
          <input
            id="totp-secret-issuer"
            type="text"
            value={issuer}
            onChange={(event) => setIssuer(event.target.value)}
            placeholder="e.g. tooldrop"
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <Field id="totp-secret-account" label="Account label (optional)">
          <input
            id="totp-secret-account"
            type="text"
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            placeholder="e.g. ada@example.com"
            className={inputClass}
            autoComplete="off"
          />
        </Field>
      </div>
      <div className="min-w-0 space-y-1.5">
        <label htmlFor="totp-secret-bytes" className={labelClass}>
          Secret length: {bytes} bytes ({bytes * 8} bits)
        </label>
        <input
          id="totp-secret-bytes"
          type="range"
          min={16}
          max={40}
          step={4}
          value={bytes}
          onChange={(event) => setBytes(Number(event.target.value))}
          className="w-full accent-[var(--accent-primary)]"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={generate} className={primaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Generate TOTP secret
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
            Clear
          </button>
        )}
      </div>
      {error && <ErrorAlert message={error} />}
      <div className="grid gap-3 lg:grid-cols-2">
        <OutputCard
          label="Base32 secret (no padding)"
          value={result?.secret ?? ""}
          fileName="totp-secret.txt"
          placeholder="The generated Base32 secret appears here."
        />
        <OutputCard
          label="otpauth URI"
          value={result?.otpauthUri ?? ""}
          fileName="totp-otpauth-uri.txt"
          placeholder="The matching otpauth:// URI appears here."
        />
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        The account label defaults to account when left blank. Secrets are generated locally and are not stored.
      </p>
    </div>
  );
}

export function TotpQrGenerator() {
  const [secret, setSecret] = useState("");
  const [issuer, setIssuer] = useState("");
  const [account, setAccount] = useState("");
  const [algorithm, setAlgorithm] = useState<"SHA1" | "SHA256" | "SHA512">("SHA1");
  const [digits, setDigits] = useState<6 | 8>(6);
  const [period, setPeriod] = useState("30");
  const [uri, setUri] = useState("");
  const [pngUrl, setPngUrl] = useState("");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const generateQr = async () => {
    setBusy(true);
    setError(null);
    try {
      const nextUri = buildOtpauthUri({
        secret,
        issuer,
        account,
        algorithm,
        digits,
        period: Number(period),
      });
      const [nextPng, nextSvg] = await Promise.all([
        QRCode.toDataURL(nextUri, { width: 512, margin: 2 }),
        QRCode.toString(nextUri, { type: "svg", width: 260, margin: 2 }),
      ]);
      setUri(nextUri);
      setPngUrl(nextPng);
      setSvg(nextSvg);
    } catch (err) {
      setUri("");
      setPngUrl("");
      setSvg("");
      setError(err instanceof Error ? err.message : "Could not generate the TOTP QR code.");
    } finally {
      setBusy(false);
    }
  };

  const randomSecret = () => {
    try {
      setSecret(generateTotpSecret({ issuer, account }).secret);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate a random secret.");
    }
  };

  const clear = () => {
    setSecret("");
    setIssuer("");
    setAccount("");
    setUri("");
    setPngUrl("");
    setSvg("");
    setError(null);
  };

  const downloadPng = () => {
    if (!pngUrl) return;
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = "totp-qr.png";
    link.click();
  };

  const downloadSvg = () => {
    if (!svg) return;
    downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "totp-qr.svg");
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <div className="md:col-span-2 xl:col-span-1">
          <Field id="totp-qr-secret" label="Base32 secret">
            <input
              id="totp-qr-secret"
              type="text"
              value={secret}
              onChange={(event) => setSecret(event.target.value)}
              placeholder="e.g. JBSWY3DPEHPK3PXP"
              className={inputClass}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
        </div>
        <Field id="totp-qr-issuer" label="Issuer (optional)">
          <input
            id="totp-qr-issuer"
            type="text"
            value={issuer}
            onChange={(event) => setIssuer(event.target.value)}
            placeholder="e.g. tooldrop"
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <Field id="totp-qr-account" label="Account label">
          <input
            id="totp-qr-account"
            type="text"
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            placeholder="e.g. ada@example.com"
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <Field id="totp-qr-algorithm" label="Algorithm">
          <select
            id="totp-qr-algorithm"
            value={algorithm}
            onChange={(event) => setAlgorithm(event.target.value as "SHA1" | "SHA256" | "SHA512")}
            className={selectClass}
          >
            <option value="SHA1">SHA1 (standard)</option>
            <option value="SHA256">SHA256</option>
            <option value="SHA512">SHA512</option>
          </select>
        </Field>
        <Field id="totp-qr-digits" label="Digits">
          <select
            id="totp-qr-digits"
            value={digits}
            onChange={(event) => setDigits(Number(event.target.value) as 6 | 8)}
            className={selectClass}
          >
            <option value={6}>6 digits</option>
            <option value={8}>8 digits</option>
          </select>
        </Field>
        <Field id="totp-qr-period" label="Period (seconds)">
          <input
            id="totp-qr-period"
            type="number"
            min={15}
            max={120}
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void generateQr()} disabled={busy} className={primaryButton}>
          <QrCode className="size-3.5" aria-hidden="true" />
          {busy ? "Generating…" : "Generate QR code"}
        </button>
        <button type="button" onClick={randomSecret} className={secondaryButton}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Random secret
        </button>
        <button type="button" onClick={clear} className={secondaryButton}>
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
      {error && <ErrorAlert message={error} />}

      <div className="grid gap-3 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className={`${cardClass} flex flex-col items-center gap-3`}>
          {svg ? (
            <div
              role="img"
              aria-label="TOTP authenticator QR code"
              className="max-w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] [&_svg]:block [&_svg]:h-56 [&_svg]:w-56"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <div className="flex h-56 w-56 max-w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] text-base text-[var(--text-muted)]">
              <QrCode className="size-6" aria-hidden="true" />
              QR preview
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={downloadPng} disabled={!pngUrl} className={primaryButton}>
              Download PNG
            </button>
            <button type="button" onClick={downloadSvg} disabled={!svg} className={secondaryButton}>
              Download SVG
            </button>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <OutputCard
            label="otpauth URI encoded in the QR"
            value={uri}
            fileName="totp-otpauth-uri.txt"
            placeholder="The otpauth:// URI appears here after generating."
          />
          <div className={cardClass}>
            <span className={labelClass}>TOTP parameters</span>
            <p className="mt-1 text-base text-[var(--text-primary)]">
              {algorithm} · {digits} digits · {period || "30"} second period
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Scan the QR with an authenticator app or import the URI directly. Secrets stay in your browser.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PortLookup() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchPorts(query), [query]);

  return (
    <div className="space-y-4">
      <Field id="port-lookup-search" label="Search common ports">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id="port-lookup-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Port number, service or protocol, e.g. 443 or SSH"
            className={`${inputClass} pl-9`}
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </Field>

      <p className="text-base text-[var(--text-secondary)]" aria-live="polite">
        Showing {results.length} of {COMMON_PORTS.length} common ports
      </p>

      {results.length > 0 ? (
        <ul className="max-h-[30rem] divide-y divide-[var(--border-subtle)] overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          {results.map((entry) => (
            <li key={`${entry.port}-${entry.protocol}-${entry.service}`} className="min-w-0 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
                  {entry.port}
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  {entry.protocol}
                </span>
                <span className="text-base font-medium text-[var(--text-primary)]">{entry.service}</span>
              </div>
              <p className="mt-1 text-base leading-relaxed text-[var(--text-secondary)]">
                {entry.description}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className={`${cardClass} text-base text-[var(--text-muted)]`}>
          No ports match “{query.trim()}”. Try a port number such as 22 or a service name such as HTTPS.
        </div>
      )}
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        This is a static offline reference. It does not scan hosts or send any network requests.
      </p>
    </div>
  );
}

export function CaesarCipher() {
  const [text, setText] = useState("");
  const [shift, setShift] = useState(3);
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [showAll, setShowAll] = useState(false);
  const output = useMemo(() => caesarCipher(text, shift, mode === "decrypt"), [text, shift, mode]);
  const allShifts = useMemo(() => (text ? caesarBruteForce(text) : []), [text]);

  return (
    <div className="space-y-4">
      <Field id="caesar-text" label="Text">
        <textarea
          id="caesar-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste text to shift…"
          className={textareaClass}
          spellCheck={false}
        />
      </Field>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="caesar-shift" className={labelClass}>
            Shift: {shift} {shift === 0 ? "(no change)" : ""}
          </label>
          <input
            id="caesar-shift"
            type="range"
            min={0}
            max={25}
            value={shift}
            onChange={(event) => setShift(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Caesar mode">
          <button type="button" aria-pressed={mode === "encrypt"} onClick={() => setMode("encrypt")} className={modeButtonClass(mode === "encrypt")}>
            Encrypt
          </button>
          <button type="button" aria-pressed={mode === "decrypt"} onClick={() => setMode("decrypt")} className={modeButtonClass(mode === "decrypt")}>
            Decrypt
          </button>
        </div>
      </div>

      <OutputCard
        label={mode === "encrypt" ? "Encrypted text" : "Decrypted text"}
        value={output}
        fileName="caesar-output.txt"
        placeholder="The shifted text appears here."
      />

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={labelClass}>Brute-force preview</span>
          <button type="button" onClick={() => setShowAll((value) => !value)} className={secondaryButton}>
            {showAll ? "Hide all 25 shifts" : "Show all 25 shifts"}
          </button>
        </div>
        {showAll &&
          (allShifts.length > 0 ? (
            <ul className="mt-3 max-h-80 divide-y divide-[var(--border-subtle)] overflow-auto">
              {allShifts.map((item) => (
                <li key={item.shift} className="flex min-w-0 gap-3 py-2">
                  <span className="w-10 shrink-0 font-mono text-xs text-[var(--text-muted)]">
                    -{item.shift}
                  </span>
                  <span className="min-w-0 break-all font-mono text-base text-[var(--text-primary)]">
                    {item.text || "—"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-base text-[var(--text-muted)]">
              Enter text above to preview all 25 decryptions.
            </p>
          ))}
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Only Latin letters A–Z and a–z are shifted. Spaces, numbers and punctuation stay unchanged.
      </p>
    </div>
  );
}

export function VigenereCipher() {
  const [text, setText] = useState("");
  const [key, setKey] = useState("");
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const state = useMemo(() => {
    if (!text) return { output: "", error: null };
    try {
      return { output: vigenereCipher(text, key, mode === "decrypt"), error: null };
    } catch (err) {
      return {
        output: "",
        error: err instanceof Error ? err.message : "Could not apply the Vigenere cipher.",
      };
    }
  }, [text, key, mode]);

  return (
    <div className="space-y-4">
      <Field id="vigenere-text" label="Text">
        <textarea
          id="vigenere-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste text to encode or decode…"
          className={textareaClass}
          spellCheck={false}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <Field id="vigenere-key" label="Keyword" hint="Letters A–Z only. The keyword repeats across alphabetic characters.">
          <input
            id="vigenere-key"
            type="text"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            placeholder="e.g. LEMON"
            className={inputClass}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Vigenere mode">
          <button type="button" aria-pressed={mode === "encrypt"} onClick={() => setMode("encrypt")} className={modeButtonClass(mode === "encrypt")}>
            Encrypt
          </button>
          <button type="button" aria-pressed={mode === "decrypt"} onClick={() => setMode("decrypt")} className={modeButtonClass(mode === "decrypt")}>
            Decrypt
          </button>
        </div>
      </div>

      {state.error && <ErrorAlert message={state.error} />}
      <OutputCard
        label={mode === "encrypt" ? "Encrypted text" : "Decrypted text"}
        value={state.output}
        fileName="vigenere-output.txt"
        placeholder="The Vigenere output appears here."
      />
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Case is preserved. Spaces, digits and punctuation are copied unchanged and do not advance the keyword position.
      </p>
    </div>
  );
}

export function Base32EncoderDecoder() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("");
  const [padding, setPadding] = useState(true);
  const state = useMemo(() => {
    if (!input) return { output: "", error: null };
    try {
      if (mode === "encode") {
        return {
          output: base32Encode(new TextEncoder().encode(input), padding),
          error: null,
        };
      }
      return {
        output: new TextDecoder().decode(validateBase32(input)),
        error: null,
      };
    } catch (err) {
      return {
        output: "",
        error: err instanceof Error ? err.message : "Could not convert this Base32 value.",
      };
    }
  }, [input, mode, padding]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Base32 direction">
        <button type="button" aria-pressed={mode === "encode"} onClick={() => setMode("encode")} className={modeButtonClass(mode === "encode")}>
          Encode text to Base32
        </button>
        <button type="button" aria-pressed={mode === "decode"} onClick={() => setMode("decode")} className={modeButtonClass(mode === "decode")}>
          Decode Base32 to text
        </button>
      </div>

      <Field id="base32-input" label={mode === "encode" ? "UTF-8 text" : "Base32 string"}>
        <textarea
          id="base32-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={mode === "encode" ? "Type text to encode as Base32…" : "Paste Base32 such as NBSWY3DP…"}
          className={textareaClass}
          spellCheck={false}
        />
      </Field>

      {mode === "encode" && (
        <label className="inline-flex items-center gap-2 text-base text-[var(--text-secondary)]">
          <input type="checkbox" checked={padding} onChange={(event) => setPadding(event.target.checked)} />
          <span>Include = padding</span>
        </label>
      )}

      {state.error && <ErrorAlert message={state.error} />}
      <OutputCard
        label={mode === "encode" ? "Base32 output" : "Decoded text"}
        value={state.output}
        fileName={mode === "encode" ? "base32.txt" : "base32-decoded.txt"}
        placeholder={mode === "encode" ? "The Base32 output appears here." : "The decoded text appears here."}
      />
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Uses the RFC 4648 alphabet (A–Z and 2–7). Decoding ignores spaces, hyphens and equals signs, and treats input case-insensitively.
      </p>
    </div>
  );
}

export function HexBase64Converter() {
  const [mode, setMode] = useState<"hex-to-base64" | "base64-to-hex">("hex-to-base64");
  const [input, setInput] = useState("");
  const state = useMemo(() => {
    if (!input.trim()) return { output: "", error: null };
    try {
      if (mode === "hex-to-base64") {
        return { output: bytesToBase64(hexToBytes(input)), error: null };
      }
      return { output: bytesToHex(base64ToBytes(input)), error: null };
    } catch (err) {
      return {
        output: "",
        error: err instanceof Error ? err.message : "Could not convert this value.",
      };
    }
  }, [input, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Conversion direction">
        <button
          type="button"
          aria-pressed={mode === "hex-to-base64"}
          onClick={() => setMode("hex-to-base64")}
          className={modeButtonClass(mode === "hex-to-base64")}
        >
          Hex to Base64
        </button>
        <button
          type="button"
          aria-pressed={mode === "base64-to-hex"}
          onClick={() => setMode("base64-to-hex")}
          className={modeButtonClass(mode === "base64-to-hex")}
        >
          Base64 to Hex
        </button>
      </div>

      <Field
        id="hex-base64-input"
        label={mode === "hex-to-base64" ? "Hexadecimal bytes" : "Base64 data"}
        hint={mode === "hex-to-base64" ? "Spaces, colons and line breaks in the hex input are ignored." : "Whitespace and line breaks in the Base64 input are ignored."}
      >
        <textarea
          id="hex-base64-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={mode === "hex-to-base64" ? "e.g. 48656c6c6f" : "e.g. SGVsbG8="}
          className={textareaClass}
          spellCheck={false}
        />
      </Field>

      {state.error && <ErrorAlert message={state.error} />}
      <OutputCard
        label={mode === "hex-to-base64" ? "Base64 output" : "Hexadecimal output"}
        value={state.output}
        fileName={mode === "hex-to-base64" ? "hex-to-base64.txt" : "base64-to-hex.txt"}
        placeholder={mode === "hex-to-base64" ? "The Base64 result appears here." : "The hexadecimal bytes appear here."}
      />
      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
        Hex input needs an even number of digits, with two digits per byte. Conversion runs locally in your browser.
      </p>
    </div>
  );
}
