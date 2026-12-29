const DOMAIN_CORRECTIONS: Record<string, string> = {
  "gmail.con": "gmail.com",
  "gmail.cmo": "gmail.com",
  "gmail.comm": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.om": "gmail.com",
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmailcom": "gmail.com",

  "hotmail.con": "hotmail.com",
  "hotmail.cmo": "hotmail.com",
  "hotmail.comm": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.co.ukk": "hotmail.co.uk",

  "outlook.con": "outlook.com",
  "outlook.cmo": "outlook.com",
  "outlok.com": "outlook.com",
  "outllook.com": "outlook.com",

  "yahoo.con": "yahoo.com",
  "yahoo.cmo": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yhaoo.com": "yahoo.com",
  "yahoo.co.ukk": "yahoo.co.uk",

  "icloud.con": "icloud.com",
  "icloud.cmo": "icloud.com",
  "icoud.com": "icloud.com",
  "iclould.com": "icloud.com",

  "live.con": "live.com",
  "live.co.ukk": "live.co.uk",

  "aol.con": "aol.com",
  "btinternet.con": "btinternet.com",
  "protonmail.con": "protonmail.com",
  "googlemail.con": "googlemail.com",
};

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidBookingEmail(
  value: unknown
): value is string {
  if (typeof value !== "string") return false;

  const email = value.trim();

  if (!email || email.length > 254) return false;

  const parts = email.split("@");

  if (parts.length !== 2) return false;

  const [local, domain] = parts;

  if (!local || local.length > 64) return false;

  if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) {
    return false;
  }

  if (
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..")
  ) {
    return false;
  }

  const labels = domain.split(".");

  if (labels.length < 2) return false;

  if (!labels.every(label =>
    /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label)
  )) {
    return false;
  }

  return /^[a-zA-Z]{2,63}$/.test(labels[labels.length - 1]);
}

export function suggestBookingEmail(
  value: string
): string | null {
  const email = normalizeEmail(value);
  const parts = email.split("@");

  if (parts.length !== 2 || !parts[0]) return null;

  const [local, domain] = parts;

  const correctedDomain = Object.prototype.hasOwnProperty.call(
    DOMAIN_CORRECTIONS,
    domain
  ) ? DOMAIN_CORRECTIONS[domain] : null;

  if (!correctedDomain) return null;

  const suggestion = `${local}@${correctedDomain}`;

  return isValidBookingEmail(suggestion)
    ? suggestion
    : null;
}
