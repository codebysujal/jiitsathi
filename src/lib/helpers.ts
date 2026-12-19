// Helper functions for email validation, formatting dates/times, and WhatsApp links.

const JIIT_EMAIL_REGEX = /^[^@\s]+@(mail\.)?jiit\.ac\.in$/i;

/** Only @mail.jiit.ac.in and @jiit.ac.in accounts are allowed. */
export function isAllowedJiitEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return JIIT_EMAIL_REGEX.test(email.trim());
}

/** Combine YYYY-MM-DD and HH:mm into a local timestamp (ms). */
export function toDepartureTimestamp(date: string, time: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).getTime();
}

/** Today's date as YYYY-MM-DD in local time. */
export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Default time rounded up to the next 30 minutes as HH:mm. */
export function getDefaultTimeString(): string {
  const now = new Date();
  now.setMinutes(Math.ceil((now.getMinutes() + 30) / 15) * 15, 0, 0);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Human-friendly date label: "Today", "Tomorrow", or "Sun, 20 Dec". */
export function formatRideDate(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const rideDate = new Date(y, (m || 1) - 1, d || 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (rideDate.getTime() === today.getTime()) return "Today";
  if (rideDate.getTime() === tomorrow.getTime()) return "Tomorrow";

  return rideDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** Convert 24h "18:30" to "6:30 PM". */
export function formatRideTime(timeStr: string): string {
  if (!timeStr) return "";
  const [hh, mm] = timeStr.split(":").map(Number);
  const date = new Date();
  date.setHours(hh || 0, mm || 0, 0, 0);
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Clean a phone number into digits only and validate at least 10 digits. */
export function sanitizePhoneNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, "").trim();
}

export function isValidPhoneNumber(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

/** Build a safe wa.me link (assumes +91 for 10-digit Indian numbers). */
export function getWhatsAppUrl(phone: string, text?: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  const encoded = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${encoded}`;
}

/** Extract sortable ms from a Firestore Timestamp or Date or number. */
export function getMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "object" && "toMillis" in value && typeof (value as { toMillis: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

/** Short first-name or safe display fallback. */
export function getInitials(name: string): string {
  const parts = (name || "J").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
/** Remove JIIT enrollment/registration IDs from names shown in the UI. */
export function cleanDisplayName(name: string): string {
  if (!name) return "JIIT Student";

  return name
    .replace(/\s+J\d{8,}\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}