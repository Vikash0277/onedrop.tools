"use client";

import { useEffect, useMemo, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/library";
import { QrCode } from "lucide-react";
import QRCode from "qrcode";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  buildEmailQrUri,
  buildSmsQrUri,
  buildVcardPayload,
} from "@/lib/engines/phase2Batch4";
import { downloadBlob } from "@/lib/image";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-28 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function QrPreviewBox({ payload, filename }: { payload: string; filename: string }) {
  const [svg, setSvg] = useState("");
  const [pngUrl, setPngUrl] = useState("");

  useEffect(() => {
    if (!payload) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const nextSvg = await QRCode.toString(payload, { type: "svg", width: 260, margin: 2 });
        const nextPng = await QRCode.toDataURL(payload, { width: 512, margin: 2 });
        if (!cancelled) {
          setSvg(nextSvg);
          setPngUrl(nextPng);
        }
      } catch {
        // Ignore invalid intermediate payload
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [payload]);

  const activeSvg = payload ? svg : "";
  const activePng = payload ? pngUrl : "";

  const downloadPng = () => {
    if (!activePng) return;
    const link = document.createElement("a");
    link.href = activePng;
    link.download = `${filename}.png`;
    link.click();
  };

  return (
    <div className={`${cardClass} flex flex-col items-center gap-3`}>
      {activeSvg ? (
        <div
          className="overflow-hidden rounded-xl bg-white p-2"
          dangerouslySetInnerHTML={{ __html: activeSvg }}
        />
      ) : (
        <div className="flex h-52 w-52 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          <QrCode className="mr-1.5 size-4" aria-hidden="true" />
          Fill fields to generate QR
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={downloadPng} disabled={!activePng} className={primaryButton}>
          Download PNG
        </button>
        <button
          type="button"
          disabled={!activeSvg}
          onClick={() => downloadBlob(new Blob([activeSvg], { type: "image/svg+xml" }), `${filename}.svg`)}
          className={primaryButton}
        >
          Download SVG
        </button>
      </div>
    </div>
  );
}

export function VcardQrCodeGenerator() {
  const [firstName, setFirstName] = useState("Ada");
  const [lastName, setLastName] = useState("Lovelace");
  const [org, setOrg] = useState("Analytical Engine");
  const [title, setTitle] = useState("Mathematician");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [email, setEmail] = useState("ada@example.com");
  const [website, setWebsite] = useState("https://tooldrop.online");

  const payload = useMemo(() => {
    try {
      return buildVcardPayload({ firstName, lastName, org, title, phone, email, website });
    } catch {
      return "";
    }
  }, [firstName, lastName, org, title, phone, email, website]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="vc-fn" className={labelClass}>First name</label><input id="vc-fn" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="vc-ln" className={labelClass}>Last name</label><input id="vc-ln" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="vc-org" className={labelClass}>Organization</label><input id="vc-org" type="text" value={org} onChange={(e) => setOrg(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="vc-title" className={labelClass}>Job title</label><input id="vc-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="vc-ph" className={labelClass}>Phone</label><input id="vc-ph" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="vc-em" className={labelClass}>Email</label><input id="vc-em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5 sm:col-span-2"><label htmlFor="vc-web" className={labelClass}>Website</label><input id="vc-web" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} className={inputClass} /></div>
      </div>
      <QrPreviewBox payload={payload} filename="vcard-qr" />
    </div>
  );
}

export function EmailQrCodeGenerator() {
  const [to, setTo] = useState("hello@example.com");
  const [subject, setSubject] = useState("Quick question");
  const [body, setBody] = useState("");

  const payload = useMemo(() => {
    try {
      return buildEmailQrUri({ to, subject, body });
    } catch {
      return "";
    }
  }, [to, subject, body]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5"><label htmlFor="em-to" className={labelClass}>Recipient email</label><input id="em-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="em-sub" className={labelClass}>Subject (optional)</label><input id="em-sub" type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="em-body" className={labelClass}>Message body (optional)</label><textarea id="em-body" value={body} onChange={(e) => setBody(e.target.value)} className={textareaClass} /></div>
      </div>
      <QrPreviewBox payload={payload} filename="email-qr" />
    </div>
  );
}

export function SmsQrCodeGenerator() {
  const [phone, setPhone] = useState("+919876543210");
  const [message, setMessage] = useState("Hi! Checking in.");

  const payload = useMemo(() => {
    try {
      return buildSmsQrUri(phone, message);
    } catch {
      return "";
    }
  }, [phone, message]);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5"><label htmlFor="sms-ph" className={labelClass}>Phone number</label><input id="sms-ph" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="sms-msg" className={labelClass}>Pre-filled SMS text</label><textarea id="sms-msg" value={message} onChange={(e) => setMessage(e.target.value)} className={textareaClass} /></div>
      </div>
      <QrPreviewBox payload={payload} filename="sms-qr" />
    </div>
  );
}

export function TextToQrCode() {
  const [text, setText] = useState("Plain text encoded offline in your browser.");
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-1.5">
        <label htmlFor="txt-qr-in" className={labelClass}>Text content</label>
        <textarea
          id="txt-qr-in"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type any note, Wi-Fi password, address or snippet…"
          className="min-h-48 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
        />
      </div>
      <QrPreviewBox payload={text.trim()} filename="text-qr" />
    </div>
  );
}

export function BarcodeScanner() {
  const [decoded, setDecoded] = useState("");
  const [format, setFormat] = useState("");
  const [error, setError] = useState<string | null>(null);

  const acceptFiles = async (incoming: File[]) => {
    const file = incoming[0];
    if (!file) return;
    setError(null);
    setDecoded("");
    setFormat("");

    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not load image."));
        img.src = url;
      });
      const reader = new BrowserMultiFormatReader();
      const result = await reader.decodeFromImageElement(img);
      setDecoded(result.getText());
      setFormat(String(result.getBarcodeFormat()));
    } catch {
      setError("No readable 1D barcode or QR code found in this image.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => void acceptFiles(f)}
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        title="Drop a photo or screenshot of a barcode or QR code"
        hint="Supports EAN-13, UPC-A, Code 128, Code 39, QR Code and DataMatrix locally"
        compact={Boolean(decoded)}
      />
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>{format ? `Decoded (${format})` : "Decoded value"}</span>
          <ResultActions value={decoded} fileName="barcode.txt" mimeType="text/plain" />
        </div>
        <p className="mt-2 break-all font-mono text-base text-[var(--text-primary)]">
          {decoded || "Upload a barcode image above to read its value."}
        </p>
      </div>
    </div>
  );
}
