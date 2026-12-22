export type WifiSecurity = "WPA" | "WEP" | "nopass";

export interface WifiQrOptions {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden?: boolean;
}

export interface UpiPaymentOptions {
  upiId: string;
  payeeName?: string;
  amount?: string;
  note?: string;
}

export interface WhatsAppLinkOptions {
  phone: string;
  message?: string;
}

export function embedLogoInQrSvg(
  svg: string,
  logoDataUrl: string,
  backgroundColor: string
): string {
  const viewBox = svg.match(
    /viewBox=["'](-?[\d.]+)\s+(-?[\d.]+)\s+([\d.]+)\s+([\d.]+)["']/
  );
  const closingTag = svg.lastIndexOf("</svg>");
  if (!viewBox || closingTag < 0) {
    throw new Error("Could not embed the logo in this QR code SVG.");
  }

  const [, originXText, originYText, widthText, heightText] = viewBox;
  const originX = Number(originXText);
  const originY = Number(originYText);
  const width = Number(widthText);
  const height = Number(heightText);
  const side = Math.min(width, height);
  if (![originX, originY, width, height].every(Number.isFinite) || side <= 0) {
    throw new Error("Could not determine the QR code SVG dimensions.");
  }

  const plateSize = side * 0.28;
  const imageSize = side * 0.2;
  const x = originX + (width - plateSize) / 2;
  const y = originY + (height - plateSize) / 2;
  const imageX = originX + (width - imageSize) / 2;
  const imageY = originY + (height - imageSize) / 2;
  const format = (value: number) => value.toFixed(2);
  const safeLogoDataUrl = logoDataUrl
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  const safeBackgroundColor = backgroundColor
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  const overlay = [
    `<rect x="${format(x)}" y="${format(y)}" width="${format(plateSize)}" height="${format(plateSize)}" rx="${format(side * 0.035)}" fill="${safeBackgroundColor}"/>`,
    `<image href="${safeLogoDataUrl}" x="${format(imageX)}" y="${format(imageY)}" width="${format(imageSize)}" height="${format(imageSize)}" preserveAspectRatio="xMidYMid meet"/>`,
  ].join("");

  return `${svg.slice(0, closingTag)}${overlay}${svg.slice(closingTag)}`;
}

export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiQrPayload(options: WifiQrOptions): string {
  const ssid = options.ssid.trim();
  if (!ssid) {
    throw new Error("Enter the Wi-Fi network name (SSID).");
  }
  if (options.security !== "nopass" && !options.password) {
    throw new Error("Enter the Wi-Fi password or choose an open network.");
  }

  const fields = [`T:${options.security}`, `S:${escapeWifiField(ssid)}`];
  if (options.security !== "nopass") {
    fields.push(`P:${escapeWifiField(options.password)}`);
  }
  if (options.hidden) {
    fields.push("H:true");
  }
  return `WIFI:${fields.join(";")};;`;
}

export function normalizeUpiId(value: string): string {
  const id = value.trim().toLowerCase();
  if (!id) {
    throw new Error("Enter a UPI ID such as name@bank.");
  }
  if (!/^[a-z0-9._-]{2,}@[a-z][a-z0-9]{1,}$/.test(id)) {
    throw new Error("Enter a valid UPI ID, for example name@okhdfcbank.");
  }
  return id;
}

export function buildUpiUri(options: UpiPaymentOptions): string {
  const pa = normalizeUpiId(options.upiId);
  const params: string[] = [`pa=${encodeURIComponent(pa)}`];
  const payee = options.payeeName?.trim();
  if (payee) {
    params.push(`pn=${encodeURIComponent(payee)}`);
  }
  const amountText = options.amount?.trim();
  if (amountText) {
    const amount = Number(amountText);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Enter a valid amount greater than zero, or leave it blank.");
    }
    params.push(`am=${encodeURIComponent(amount.toFixed(2))}`);
  }
  params.push("cu=INR");
  const note = options.note?.trim();
  if (note) {
    params.push(`tn=${encodeURIComponent(note)}`);
  }
  return `upi://pay?${params.join("&")}`;
}

export function normalizePhoneNumber(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  if (digits.length < 6 || digits.length > 15) {
    throw new Error("Enter a phone number with country code, 6 to 15 digits.");
  }
  return digits;
}

export function buildWhatsAppLink(options: WhatsAppLinkOptions): string {
  const phone = normalizePhoneNumber(options.phone);
  const base = `https://wa.me/${phone}`;
  const message = options.message?.trim();
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
