/** Webmail by the address's domain. */
const INBOXES = [
  { name: "Gmail", domains: ["gmail.com", "googlemail.com"], url: "https://mail.google.com/mail/" },
  { name: "Outlook", domains: ["outlook.com", "outlook.es", "hotmail.com", "hotmail.es", "live.com", "live.com.ar", "hotmail.com.ar", "outlook.com.ar", "msn.com"], url: "https://outlook.live.com/mail/" },
  { name: "Yahoo Mail", domains: ["yahoo.com", "yahoo.es", "yahoo.com.ar"], url: "https://mail.yahoo.com/" },
  { name: "iCloud Mail", domains: ["icloud.com", "me.com", "mac.com"], url: "https://www.icloud.com/mail" },
  { name: "Proton Mail", domains: ["proton.me", "protonmail.com"], url: "https://mail.proton.me/" },
];

/** Where to read this address's mail, or null when the domain isn't one we know. */
export function inboxFor(email: string) {
  const domain = email.split("@").pop()?.toLowerCase() ?? "";
  const inbox = INBOXES.find(({ domains }) => domains.includes(domain));
  if (!inbox) return null;
  // Gmail opens the matching account when several are signed in.
  const url = inbox.name === "Gmail" ? `${inbox.url}?authuser=${encodeURIComponent(email)}` : inbox.url;
  return { name: inbox.name, url };
}
