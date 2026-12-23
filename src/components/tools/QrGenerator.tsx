"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Download,
  Copy,
  Check,
  RotateCcw,
  ArrowRight,
  X,
} from "lucide-react";
import { consumePendingText, setPendingFile } from "@/lib/pendingInputStore";
import { embedLogoInQrSvg } from "@/lib/engines/qr";

type ErrorCorrection = "L" | "M" | "Q" | "H";
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ACCEPTED_LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

function readLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the logo file."));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Could not read the logo file."));
        return;
      }

      const image = new Image();
      image.onerror = () =>
        reject(new Error("This logo file is invalid or unsupported."));
      image.onload = () => {
        if (!image.naturalWidth || !image.naturalHeight) {
          reject(new Error("This logo file is invalid or unsupported."));
          return;
        }
        if (
          image.naturalWidth > 4096 ||
          image.naturalHeight > 4096 ||
          image.naturalWidth * image.naturalHeight > 16_000_000
        ) {
          reject(new Error("Choose a logo no larger than 16 megapixels."));
          return;
        }
        resolve(result);
      };
      image.src = result;
    };
    reader.readAsDataURL(file);
  });
}

interface QrGeneratorProps {
  pendingKey?: string;
  defaultText?: string;
}

export function QrGenerator({
  pendingKey = "link-to-qr-generator",
  defaultText = "https://example.com",
}: QrGeneratorProps = {}) {
  const router = useRouter();
  const [text, setText] = useState(defaultText);
  const [size, setSize] = useState(256);
  const [ecLevel, setEcLevel] = useState<ErrorCorrection>("M");
  const [fgColor, setFgColor] = useState("#09090b");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoFileName, setLogoFileName] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const logoLoadId = useRef(0);

  useEffect(() => {
    const loadPending = () => {
      const pendingUrl = consumePendingText(pendingKey);
      if (pendingUrl !== null) {
        queueMicrotask(() => setText(pendingUrl));
      }
    };
    loadPending();
    window.addEventListener("onedrop:pending-input", loadPending);
    return () => window.removeEventListener("onedrop:pending-input", loadPending);
  }, [pendingKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const value = text.trim() || " ";
    let cancelled = false;
    QRCode.toCanvas(
      canvas,
      value,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: {
          dark: fgColor,
          light: bgColor,
        },
      },
      (err) => {
        if (cancelled) return;
        if (err) {
          setError(err.message);
          return;
        }

        if (!logoDataUrl) {
          setError(null);
          return;
        }

        const logo = new Image();
        logo.onerror = () => {
          if (!cancelled) setError("Could not render the selected logo.");
        };
        logo.onload = () => {
          if (cancelled) return;
          const context = canvas.getContext("2d");
          if (!context) {
            setError("Could not render the logo in this browser.");
            return;
          }

          const side = Math.min(canvas.width, canvas.height);
          const logoSide = side * 0.2;
          const plateSide = side * 0.28;
          const left = (canvas.width - plateSide) / 2;
          const top = (canvas.height - plateSide) / 2;
          context.fillStyle = bgColor;
          context.fillRect(left, top, plateSide, plateSide);

          const scale = Math.min(
            logoSide / logo.naturalWidth,
            logoSide / logo.naturalHeight
          );
          const width = logo.naturalWidth * scale;
          const height = logo.naturalHeight * scale;
          context.drawImage(
            logo,
            (canvas.width - width) / 2,
            (canvas.height - height) / 2,
            width,
            height
          );
          setError(null);
        };
        logo.src = logoDataUrl;
      }
    );
    return () => {
      cancelled = true;
    };
  }, [text, size, ecLevel, fgColor, bgColor, logoDataUrl]);

  const selectLogo = async (file: File | undefined) => {
    if (!file) return;
    const loadId = ++logoLoadId.current;
    setLogoError(null);

    try {
      if (file.size > MAX_LOGO_BYTES) {
        throw new Error("Choose a logo smaller than 2 MB.");
      }
      if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
        throw new Error("Choose a PNG, JPEG, or WebP logo.");
      }

      const dataUrl = await readLogoFile(file);
      if (loadId !== logoLoadId.current) return;
      setLogoDataUrl(dataUrl);
      setLogoFileName(file.name);
      setEcLevel("H");
    } catch (err) {
      if (loadId !== logoLoadId.current) return;
      setLogoDataUrl(null);
      setLogoFileName(null);
      setLogoError(
        err instanceof Error ? err.message : "Could not load this logo."
      );
    }
  };

  const removeLogo = () => {
    logoLoadId.current += 1;
    setLogoDataUrl(null);
    setLogoFileName(null);
    setLogoError(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "qrcode.png";
    a.click();
  };

  const downloadSvg = async () => {
    try {
      const svg = await QRCode.toString(text.trim() || " ", {
        type: "svg",
        margin: 2,
        errorCorrectionLevel: ecLevel,
        color: {
          dark: fgColor,
          light: bgColor,
        },
      });
      const brandedSvg = logoDataUrl
        ? embedLogoInQrSvg(svg, logoDataUrl, bgColor)
        : svg;
      const blob = new Blob([brandedSvg], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "qrcode.svg";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export SVG");
    }
  };

  const copyPng = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        setError("Clipboard image copy is not supported in this browser.");
      }
    });
  };

  const sendToImageConverter = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], "qrcode.png", { type: "image/png" });
      setPendingFile("image-converter", file);
      window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
      router.push("/image-converter");
    }, "image/png");
  };

  const reset = () => {
    setText(defaultText);
    setSize(256);
    setEcLevel("M");
    setFgColor("#09090b");
    setBgColor("#ffffff");
    setError(null);
    removeLogo();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
      <div className="space-y-4">
        <div>
          <label
            htmlFor="qr-input"
            className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
          >
            URL or Text
          </label>
          <textarea
            id="qr-input"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="https://example.com"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label
              htmlFor="qr-size"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Size (px)
            </label>
            <select
              id="qr-size"
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs text-[var(--text-primary)]"
            >
              <option value={192}>192px</option>
              <option value={256}>256px</option>
              <option value={384}>384px</option>
              <option value={512}>512px</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="qr-ec"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Error Correction
            </label>
            <select
              id="qr-ec"
              value={ecLevel}
              onChange={(e) => setEcLevel(e.target.value as ErrorCorrection)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 font-mono text-xs text-[var(--text-primary)]"
            >
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="qr-fg"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Foreground
            </label>
            <input
              id="qr-fg"
              type="color"
              value={fgColor}
              onChange={(e) => setFgColor(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            />
          </div>

          <div>
            <label
              htmlFor="qr-bg"
              className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Background
            </label>
            <input
              id="qr-bg"
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-9 w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="block text-xs font-medium text-[var(--text-secondary)]">
            Company logo (optional)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={logoInputRef}
              id="qr-logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-describedby="qr-logo-help"
              onChange={(event) => {
                void selectLogo(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
              className="peer sr-only"
            />
            <label
              htmlFor="qr-logo"
              className="inline-flex cursor-pointer items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] hover:border-[var(--border-strong)] peer-focus-visible:outline-2 peer-focus-visible:outline-[var(--accent-primary)]"
            >
              Choose logo
            </label>
            {logoFileName ? (
              <>
                <span
                  className="max-w-48 truncate text-xs text-[var(--text-secondary)]"
                  title={logoFileName}
                >
                  {logoFileName}
                </span>
                <button
                  type="button"
                  onClick={removeLogo}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Remove logo
                </button>
              </>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                No logo selected
              </span>
            )}
          </div>
          <p id="qr-logo-help" className="text-xs text-[var(--text-muted)]">
            PNG, JPEG, or WebP up to 2 MB. Processed only in your browser. High
            error correction is selected when a logo is added.
          </p>
          {logoError && (
            <p role="alert" className="text-xs text-[var(--danger)]">
              {logoError}
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs text-[var(--danger)]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export SVG</span>
          </button>
          <button
            type="button"
            onClick={copyPng}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied PNG" : "Copy PNG"}</span>
          </button>
          <button
            type="button"
            onClick={sendToImageConverter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90"
          >
            <span>Send to Image Converter</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <canvas ref={canvasRef} className="max-w-full rounded-lg" />
      </div>
    </div>
  );
}
