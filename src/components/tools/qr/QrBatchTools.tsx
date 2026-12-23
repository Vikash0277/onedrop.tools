"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  RotateCcw,
  ScanLine,
  Square,
} from "lucide-react";
import {
  buildUpiUri,
  buildWhatsAppLink,
  buildWifiQrPayload,
  type WifiSecurity,
} from "@/lib/engines/qr";
import { encodeCode128B, encodeCode39 } from "@/lib/barcode";
import { loadImageFile } from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import { QrGenerator } from "@/components/tools/QrGenerator";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

type ErrorCorrection = "L" | "M" | "Q" | "H";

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

function useCopyState() {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async (value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }, []);
  return { copied, copy };
}

function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const { copied, copy } = useCopyState();
  return (
    <button
      type="button"
      onClick={() => void copy(value)}
      disabled={!value}
      className={secondaryButton}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Shared QR preview with PNG and SVG export                           */
/* ------------------------------------------------------------------ */

interface QrPreviewProps {
  payload: string;
  fileName?: string;
  size?: number;
  ecLevel?: ErrorCorrection;
  fgColor?: string;
  bgColor?: string;
}

function QrPreview({
  payload,
  fileName = "qr-code",
  size = 320,
  ecLevel = "M",
  fgColor = "#09090b",
  bgColor = "#ffffff",
}: QrPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [svgCopied, setSvgCopied] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!payload) return;
    QRCode.toCanvas(
      canvas,
      payload,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: { dark: fgColor, light: bgColor },
      },
      (err) => {
        setError(err ? err.message : null);
      }
    );
  }, [bgColor, ecLevel, fgColor, payload, size]);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${fileName}.png`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    }, "image/png");
  };

  const downloadSvg = async () => {
    if (!payload) return;
    try {
      const svg = await QRCode.toString(payload, {
        type: "svg",
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: { dark: fgColor, light: bgColor },
      });
      const blob = new Blob([svg], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${fileName}.svg`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export SVG.");
    }
  };

  const copySvg = async () => {
    if (!payload) return;
    try {
      const svg = await QRCode.toString(payload, {
        type: "svg",
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: { dark: fgColor, light: bgColor },
      });
      await navigator.clipboard.writeText(svg);
      setSvgCopied(true);
      window.setTimeout(() => setSvgCopied(false), 1600);
    } catch {
      setError("Clipboard access was blocked. Use the download buttons instead.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        {payload ? (
          <canvas
            ref={canvasRef}
            className="max-w-full rounded-lg"
            aria-label="Generated QR code preview"
          />
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            Fill in the form to generate a QR code.
          </p>
        )}
      </div>
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={downloadPng}
          disabled={!payload}
          className={primaryButton}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download PNG
        </button>
        <button
          type="button"
          onClick={() => void downloadSvg()}
          disabled={!payload}
          className={secondaryButton}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export SVG
        </button>
        <button
          type="button"
          onClick={() => void copySvg()}
          disabled={!payload}
          className={secondaryButton}
        >
          {svgCopied ? (
            <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {svgCopied ? "Copied SVG" : "Copy SVG"}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* QR Code Generator                                                   */
/* ------------------------------------------------------------------ */

export function QrCodeGenerator() {
  return (
    <QrGenerator
      pendingKey="qr-code-generator"
      defaultText="https://tooldrop.online"
    />
  );
}

/* ------------------------------------------------------------------ */
/* WiFi QR Code Generator                                              */
/* ------------------------------------------------------------------ */

export function WifiQrCodeGenerator() {
  const [ssid, setSsid] = useState("Home WiFi");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState<WifiSecurity>("WPA");
  const [hidden, setHidden] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const outcome = useMemo(() => {
    try {
      return {
        payload: buildWifiQrPayload({ ssid, password, security, hidden }),
        error: null as string | null,
      };
    } catch (error) {
      return {
        payload: "",
        error: error instanceof Error ? error.message : "Could not build Wi-Fi payload.",
      };
    }
  }, [hidden, password, security, ssid]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="wifi-ssid" className={labelClass}>
              Network name (SSID)
            </label>
            <input
              id="wifi-ssid"
              value={ssid}
              onChange={(event) => setSsid(event.target.value)}
              placeholder="Home WiFi"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="wifi-security" className={labelClass}>
              Security
            </label>
            <select
              id="wifi-security"
              value={security}
              onChange={(event) => setSecurity(event.target.value as WifiSecurity)}
              className={selectClass}
            >
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP (older routers)</option>
              <option value="nopass">Open network (no password)</option>
            </select>
          </div>
        </div>

        {security !== "nopass" && (
          <div>
            <label htmlFor="wifi-password" className={labelClass}>
              Password
            </label>
            <div className="flex gap-2">
              <input
                id="wifi-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter network password"
                autoComplete="off"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className={secondaryButton}
                aria-pressed={showPassword}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(event) => setHidden(event.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          This network hides its SSID
        </label>

        {outcome.error && <ErrorAlert message={outcome.error} />}

        {outcome.payload && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              QR payload
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
                {outcome.payload}
              </code>
              <CopyButton value={outcome.payload} label="Copy payload" />
            </div>
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          Guests scan this code with their phone camera to join the network
          without typing the password. Anyone who can see the code can read the
          credentials, so avoid posting it publicly.
        </div>
      </div>

      <QrPreview
        payload={outcome.payload}
        fileName="wifi-qr-code"
        size={320}
        ecLevel="M"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* UPI QR Code Generator                                               */
/* ------------------------------------------------------------------ */

export function UpiQrCodeGenerator() {
  const [upiId, setUpiId] = useState("yourname@okhdfcbank");
  const [payeeName, setPayeeName] = useState("Your Store");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("Payment for order");

  const outcome = useMemo(() => {
    try {
      return {
        payload: buildUpiUri({ upiId, payeeName, amount, note }),
        error: null as string | null,
      };
    } catch (error) {
      return {
        payload: "",
        error: error instanceof Error ? error.message : "Could not build UPI link.",
      };
    }
  }, [amount, note, payeeName, upiId]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="upi-id" className={labelClass}>
              UPI ID / VPA
            </label>
            <input
              id="upi-id"
              value={upiId}
              onChange={(event) => setUpiId(event.target.value)}
              placeholder="name@okhdfcbank"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="upi-name" className={labelClass}>
              Payee name (shown in app)
            </label>
            <input
              id="upi-name"
              value={payeeName}
              onChange={(event) => setPayeeName(event.target.value)}
              placeholder="Your Store"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="upi-amount" className={labelClass}>
              Amount in INR (optional)
            </label>
            <input
              id="upi-amount"
              type="number"
              min={1}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Leave blank to let payer enter"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="upi-note" className={labelClass}>
              Transaction note (optional)
            </label>
            <input
              id="upi-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Order #1048"
              className={inputClass}
            />
          </div>
        </div>

        {outcome.error && <ErrorAlert message={outcome.error} />}

        {outcome.payload && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              Generated UPI URI
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
                {outcome.payload}
              </code>
              <CopyButton value={outcome.payload} label="Copy URI" />
            </div>
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          Works with UPI apps such as GPay, PhonePe, Paytm and BHIM. The payer
          still confirms the payment inside their own app. Leave the amount blank
          if the customer should type it, or set a fixed amount for quick
          collections.
        </div>
      </div>

      <QrPreview
        payload={outcome.payload}
        fileName="upi-qr-code"
        size={320}
        ecLevel="M"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* WhatsApp QR & Link                                                  */
/* ------------------------------------------------------------------ */

function WhatsAppStudio({ focus }: { focus: "qr" | "link" }) {
  const [phone, setPhone] = useState("919876543210");
  const [message, setMessage] = useState("Hi! I'd like to know more about your products.");

  const outcome = useMemo(() => {
    try {
      return {
        link: buildWhatsAppLink({ phone, message }),
        error: null as string | null,
      };
    } catch (error) {
      return {
        link: "",
        error: error instanceof Error ? error.message : "Could not build WhatsApp link.",
      };
    }
  }, [message, phone]);

  const linkCard = (
    <div className="space-y-2">
      <div className="text-xs font-medium text-[var(--text-secondary)]">
        Click-to-chat link
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
          {outcome.link || "Enter a phone number to build your link"}
        </code>
        <CopyButton value={outcome.link} label="Copy link" />
      </div>
    </div>
  );

  return (
    <div
      className={`grid gap-6 ${
        focus === "qr" ? "lg:grid-cols-[minmax(0,1fr)_340px]" : "lg:grid-cols-[minmax(0,1fr)_320px]"
      }`}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="wa-phone" className={labelClass}>
              WhatsApp number with country code
            </label>
            <input
              id="wa-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="919876543210"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Digits only, including country code. No plus sign or leading zero.
            </p>
          </div>
          <div>
            <label htmlFor="wa-message" className={labelClass}>
              Pre-filled message (optional)
            </label>
            <textarea
              id="wa-message"
              rows={3}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Hello, I have a question…"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        {outcome.error && <ErrorAlert message={outcome.error} />}

        {linkCard}

        {outcome.link && (
          <div className="flex flex-wrap gap-2">
            <a
              href={outcome.link}
              target="_blank"
              rel="noreferrer noopener"
              className={primaryButton}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open chat on WhatsApp
            </a>
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          wa.me opens the WhatsApp app or web chat with your message already
          typed. The contact still has to press send, so nothing is messaged
          automatically.
        </div>
      </div>

      {focus === "qr" ? (
        <QrPreview payload={outcome.link} fileName="whatsapp-qr-code" size={320} />
      ) : (
        <div className="space-y-3">
          <QrPreview payload={outcome.link} fileName="whatsapp-qr-code" size={280} />
        </div>
      )}
    </div>
  );
}

export function WhatsappQrCodeGenerator() {
  return <WhatsAppStudio focus="qr" />;
}

export function WhatsappLinkGenerator() {
  return <WhatsAppStudio focus="link" />;
}

/* ------------------------------------------------------------------ */
/* Barcode Generator                                                   */
/* ------------------------------------------------------------------ */

export function BarcodeGenerator() {
  const [value, setValue] = useState("TOOLDROP-2026");
  const [symbology, setSymbology] = useState<"code128" | "code39">("code128");
  const [barHeight, setBarHeight] = useState(84);
  const [showText, setShowText] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const outcome = useMemo(() => {
    try {
      const cleaned = value.trim();
      if (!cleaned) throw new Error("Enter a value to encode as a barcode.");
      if (symbology === "code128") {
        return {
          encoded: encodeCode128B(cleaned, 1.8),
          error: null as string | null,
        };
      }
      if (!/^[0-9A-Za-z\-. $/+%]+$/.test(cleaned) || cleaned.includes("*")) {
        throw new Error(
          "Code 39 supports uppercase letters, digits, spaces and - . $ / + % only."
        );
      }
      return {
        encoded: encodeCode39(cleaned, 2, 2.5),
        error: null as string | null,
      };
    } catch (err) {
      return {
        encoded: null,
        error: err instanceof Error ? err.message : "Could not generate barcode.",
      };
    }
  }, [symbology, value]);

  const bars = outcome.encoded?.bars ?? [];
  const pad = 22;
  const svgWidth = Math.max(260, Math.ceil((outcome.encoded?.totalWidth ?? 0) + pad * 2));
  const svgHeight = barHeight + (showText ? 64 : 34);

  const buildSvgString = () => {
    if (!outcome.encoded) return "";
    const rects = bars
      .map(
        (bar) =>
          `<rect x="${(pad + bar.x).toFixed(2)}" y="18" width="${bar.width.toFixed(2)}" height="${barHeight}" fill="#000000" />`
      )
      .join("");
    const label = showText
      ? `<text x="${svgWidth / 2}" y="${18 + barHeight + 24}" text-anchor="middle" font-family="monospace" font-size="15" fill="#000000">${outcome.encoded.normalizedText
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")}</text>`
      : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}"><rect width="100%" height="100%" fill="#ffffff" />${rects}${label}</svg>`;
  };

  const downloadSvg = () => {
    const markup = buildSvgString();
    if (!markup) return;
    const blob = new Blob([markup], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "barcode.svg";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const downloadPng = async () => {
    const markup = buildSvgString();
    if (!markup) return;
    setError(null);
    try {
      const svgBlob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
      const svgUrl = URL.createObjectURL(svgBlob);
      const image = new window.Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not render the barcode image."));
        image.src = svgUrl;
      });
      const scale = 3;
      const canvas = document.createElement("canvas");
      canvas.width = svgWidth * scale;
      canvas.height = svgHeight * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
      ctx.scale(scale, scale);
      ctx.drawImage(image, 0, 0, svgWidth, svgHeight);
      URL.revokeObjectURL(svgUrl);
      await new Promise<void>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Could not encode the barcode PNG."));
            return;
          }
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "barcode.png";
          anchor.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1200);
          resolve();
        }, "image/png");
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download barcode PNG.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="barcode-value" className={labelClass}>
            Barcode value
          </label>
          <input
            id="barcode-value"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="SKU-1048-BLK"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="barcode-symbology" className={labelClass}>
            Symbology
          </label>
          <select
            id="barcode-symbology"
            value={symbology}
            onChange={(event) =>
              setSymbology(event.target.value as "code128" | "code39")
            }
            className={selectClass}
          >
            <option value="code128">Code 128B (compact, ASCII)</option>
            <option value="code39">Code 39 (alphanumeric, wide)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="barcode-height" className={labelClass}>
            Bar height: {barHeight}px
          </label>
          <input
            id="barcode-height"
            type="range"
            min={48}
            max={160}
            value={barHeight}
            onChange={(event) => setBarHeight(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <label className="flex cursor-pointer items-end gap-2 pb-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={showText}
            onChange={(event) => setShowText(event.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          Print human-readable value below bars
        </label>
      </div>

      {(error || outcome.error) && <ErrorAlert message={error ?? outcome.error ?? ""} />}

      {outcome.encoded ? (
        <>
          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              width={svgWidth}
              height={svgHeight}
              role="img"
              aria-label={`Barcode for ${outcome.encoded.normalizedText}`}
              className="h-auto max-h-[280px] max-w-full rounded-lg"
            >
              <rect width="100%" height="100%" fill="#ffffff" />
              {bars.map((bar, index) => (
                <rect
                  key={`${index}-${bar.x}`}
                  x={pad + bar.x}
                  y={18}
                  width={bar.width}
                  height={barHeight}
                  fill="#000000"
                />
              ))}
              {showText && (
                <text
                  x={svgWidth / 2}
                  y={18 + barHeight + 24}
                  textAnchor="middle"
                  fontFamily="monospace"
                  fontSize={15}
                  fill="#000000"
                >
                  {outcome.encoded.normalizedText}
                </text>
              )}
            </svg>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void downloadPng()} className={primaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download PNG
            </button>
            <button type="button" onClick={downloadSvg} className={secondaryButton}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download SVG
            </button>
            <CopyButton value={value} label="Copy value" />
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            {outcome.encoded.normalizedText.length} characters encoded with{" "}
            {symbology === "code128" ? "Code 128B" : "Code 39"} · exported on a white
            background for reliable scanning.
          </p>
        </>
      ) : (
        !outcome.error && <ErrorAlert message={outcome.error ?? "Enter a barcode value."} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* QR Code Scanner                                                     */
/* ------------------------------------------------------------------ */

export function QrCodeScanner() {
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const { copied, copy } = useCopyState();

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const scanImage = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult(null);
    setBusy(true);
    setFileName(file.name);
    try {
      const loaded = await loadImageFile(file);
      try {
        const { default: jsQR } = await import("jsqr");
        const maxEdge = 1600;
        const scale = Math.min(1, maxEdge / Math.max(loaded.width, loaded.height));
        const width = Math.max(1, Math.round(loaded.width * scale));
        const height = Math.max(1, Math.round(loaded.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
        ctx.drawImage(loaded.image, 0, 0, width, height);
        const data = ctx.getImageData(0, 0, width, height);
        const found = jsQR(data.data, width, height, {
          inversionAttempts: "attemptBoth",
        });
        if (!found?.data) {
          throw new Error(
            "No QR code was found. Try a sharper, closer photo with the whole code visible."
          );
        }
        setResult(found.data);
      } finally {
        URL.revokeObjectURL(loaded.url);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not scan this image."
      );
    } finally {
      setBusy(false);
    }
  }, []);

  usePendingInput("qr-code-scanner", (files) => {
    void scanImage(files);
  });

  const startCamera = async () => {
    setError(null);
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      const { default: jsQR } = await import("jsqr");
      const scanFrame = () => {
        const activeVideo = videoRef.current;
        if (!activeVideo || !streamRef.current) return;
        if (activeVideo.readyState === activeVideo.HAVE_ENOUGH_DATA) {
          const maxEdge = 900;
          const scale = Math.min(
            1,
            maxEdge / Math.max(activeVideo.videoWidth, activeVideo.videoHeight)
          );
          const width = Math.max(1, Math.round(activeVideo.videoWidth * scale));
          const height = Math.max(1, Math.round(activeVideo.videoHeight * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(activeVideo, 0, 0, width, height);
            const frame = ctx.getImageData(0, 0, width, height);
            const found = jsQR(frame.data, width, height, {
              inversionAttempts: "dontInvert",
            });
            if (found?.data) {
              setResult(found.data);
              setFileName("Camera scan");
              stopCamera();
              return;
            }
          }
        }
        rafRef.current = window.requestAnimationFrame(scanFrame);
      };
      rafRef.current = window.requestAnimationFrame(scanFrame);
    } catch (err) {
      stopCamera();
      setError(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access or upload an image instead."
          : "Could not start the camera. Upload a photo of the QR code instead."
      );
    }
  };

  const isUrl = result ? /^https?:\/\//i.test(result) : false;
  const isImageFile = (file: File) => file.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(file.name);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => (cameraOn ? stopCamera() : void startCamera())}
          className={primaryButton}
        >
          {cameraOn ? (
            <Square className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {cameraOn ? "Stop camera" : "Scan with camera"}
        </button>
        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setError(null);
              setFileName(null);
            }}
            className={secondaryButton}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Scan another
          </button>
        )}
      </div>

      <div className={cameraOn ? "block" : "hidden"}>
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          <video
            ref={videoRef}
            muted
            playsInline
            className="mx-auto max-h-[360px] w-full object-contain"
            aria-label="Camera preview for QR scanning"
          />
          <span className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-[var(--accent-primary)] opacity-70" />
        </div>
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          Hold the QR code steady inside the frame.
        </p>
      </div>

      <div data-image-dropzone="true">
        <ImageDropzone
          onFiles={(files) => {
            const file = files[0];
            if (file && !isImageFile(file)) {
              setError("Choose an image file that contains a QR code.");
              return;
            }
            void scanImage(files);
          }}
          title="Drop a QR code image or click to browse"
          hint="PNG · JPG · WebP · decoded on your device"
          compact={Boolean(result)}
        />
      </div>

      {busy && (
        <p className="flex items-center gap-2 text-sm text-[var(--text-secondary)]" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Looking for a QR code…
        </p>
      )}

      {error && <ErrorAlert message={error} />}

      {result && (
        <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <ScanLine className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            Decoded from {fileName ?? "image"}
          </div>
          <p className="break-all font-mono text-base text-[var(--text-primary)]">
            {result}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copy(result)}
              className={primaryButton}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy result"}
            </button>
            {isUrl && (
              <a
                href={result}
                target="_blank"
                rel="noreferrer noopener"
                className={secondaryButton}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open link
              </a>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Images are decoded locally and never uploaded.
          </p>
        </div>
      )}

      {!result && !busy && !error && !cameraOn && (
        <p className="text-sm text-[var(--text-secondary)]">
          Scan a QR code from a screenshot or photo, or use your device camera.
          Nothing is sent to a server.
        </p>
      )}
    </div>
  );
}
