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
