import { formatCents } from "@/domain/money";
import type {
  ContactProfile,
  DeliveryItem,
  Location,
  MatchRecord,
  PosOrder,
  Source,
} from "@/domain/types";
import { formatStoreAddress, formatStoreLine, platformLabel } from "@/domain/types";

const CONTACT_TOKENS = {
  name: ["[Your name]", "[Name]"],
  title: ["[Your title]", "[Title]"],
  phone: ["[Phone]", "[Phone number]"],
  email: ["[Merchant account email]"],
} as const;

export function letterBlanks(text: string): string[] {
  return [...new Set(text.match(/\[[^\]]+\]/g) ?? [])];
}

export function hasLetterBlanks(text: string): boolean {
  return letterBlanks(text).length > 0;
}

export const MAX_DISPUTE_EVIDENCE = 4;
export const MAX_EVIDENCE_BYTES = 700_000;

export function evidencePack(input: {
  evidenceNotes?: string;
  evidence?: Array<{ name: string }>;
}): string {
  const names = (input.evidence ?? []).map((item) => `- ${item.name}`);
  const note = input.evidenceNotes?.trim() ?? "";
  if (!names.length && !note) {
    return "";
  }
  return [
    "",
    "Attached on my end:",
    ...names,
    note ? note : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

const EVIDENCE_MARK = "— extra from our side —";
const PHOTO_LINES = [
  "I have photo proof of it getting sent — please see the image below.",
  "We've got a picture of it leaving the window. I stuck it under this note.",
  "There's a photo below if it helps to see it going out.",
];
const FILE_LINES = [
  "Use the file below as a reference for what I'm seeing on my end.",
  "I'm attaching a file from our side so you can match the same line.",
  "There's a file under this note if you want to compare it with yours.",
];
const MIXED_LINES = [
  "I attached a photo and a file below so you can see what we're seeing.",
  "Photo plus a file from our side are under this note, in case that's useful.",
];

function pickLine(lines: string[], seed: string): string {
  let n = 0;
  for (let i = 0; i < seed.length; i += 1) {
    n = (n + seed.charCodeAt(i)) % 997;
  }
  return lines[n % lines.length] ?? lines[0] ?? "";
}

export function evidenceMention(evidence: Array<{ name: string; mime: string }>): string {
  if (!evidence.length) {
    return "";
  }
  const seed = evidence.map((item) => item.name).join("|");
  const photos = evidence.filter((item) => item.mime.startsWith("image/"));
  const files = evidence.filter((item) => !item.mime.startsWith("image/"));
  if (photos.length && files.length) {
    return pickLine(MIXED_LINES, seed);
  }
  if (photos.length) {
    return pickLine(PHOTO_LINES, seed);
  }
  return pickLine(FILE_LINES, seed);
}

export function applyEvidenceToLetter(
  body: string,
  evidence: Array<{ name: string; mime: string }>,
): string {
  const signed = body.match(SIGNATURE_MARK)?.[0]?.trim() ?? "";
  const core = stripSignature(body)
    .replace(new RegExp(`\\n*${EVIDENCE_MARK}\\n[\\s\\S]*$`), "")
    .trimEnd();
  const mention = evidenceMention(evidence);
  if (!mention) {
    return signed ? `${core}\n\n${signed}` : core;
  }
  const block = `${EVIDENCE_MARK}\n${mention}`;
  return signed ? `${core}\n\n${block}\n\n${signed}` : `${core}\n\n${block}`;
}

function contactLine(value: string | undefined, fallback: string): string {
  const filled = value?.trim();
  return filled || fallback;
}

const SIGNATURE_MARK = /\nThank you,\s*\n[\s\S]*$/i;

export function stripSignature(body: string): string {
  return body.replace(SIGNATURE_MARK, "").trimEnd();
}

export function signatureBlock(contact: ContactProfile, businessName: string): string {
  return [
    "Thank you,",
    contactLine(contact.name, "[Your name]"),
    contactLine(contact.title, "[Your title]"),
    businessName.trim() || "[Business name]",
    contactLine(contact.phone, "[Phone]"),
    contactLine(contact.email, "[Merchant account email]"),
  ].join("\n");
}

export function stampSignature(
  body: string,
  contact: ContactProfile,
  businessName: string,
): string {
  return `${stripSignature(body)}\n\n${signatureBlock(contact, businessName)}`;
}

export function applyContactToLetter(
  body: string,
  contact: ContactProfile,
  businessName = "",
): string {
  let next = body;
  const replacements: Array<[readonly string[], string]> = [
    [CONTACT_TOKENS.name, contact.name],
    [CONTACT_TOKENS.title, contact.title],
    [CONTACT_TOKENS.phone, contact.phone],
    [CONTACT_TOKENS.email, contact.email],
  ];
  for (const [tokens, value] of replacements) {
    const filled = value.trim();
    if (!filled) continue;
    for (const token of tokens) {
      next = next.replaceAll(token, filled);
    }
  }
  return stampSignature(next, contact, businessName);
}

function subjectLine(body: string): string {
  const first = body.split("\n")[0] ?? "Reconciliation follow-up";
  return first.replace(/^Subject:\s*/i, "").trim();
}

export function supportEmailFor(
  sources: Source[],
  platform: MatchRecord["platform"],
): string {
  if (platform === "bank") {
    return sources.find((source) => source.kind === "bank")?.supportEmail ?? "";
  }
  return (
    sources.find((source) => source.kind === "delivery" && source.platform === platform)
      ?.supportEmail ?? ""
  );
}

export function usableSupportEmail(email: string | undefined): string {
  const trimmed = email?.trim() ?? "";
  if (!trimmed.includes("@")) {
    return "";
  }
  const host = trimmed.split("@")[1]?.toLowerCase() ?? "";
  if (host.endsWith(".example") || host === "example.com") {
    return "";
  }
  return trimmed;
}

export type FilingGuide = {
  headline: string;
  portalLabel: string;
  portalUrl: string;
  steps: string[];
};

export function filingGuide(platform: MatchRecord["platform"]): FilingGuide {
  if (platform === "uber_eats") {
    return {
      headline: "File this in Uber yourself.",
      portalLabel: "Open Uber Restaurant Manager",
      portalUrl: "https://restaurant.uber.com",
      steps: [
        "Log in as the restaurant.",
        "Find this order under Orders.",
        "Help → support on that order. Uber will not honor a third party.",
        "Paste this letter. Attach a photo if you have one.",
      ],
    };
  }
  if (platform === "grubhub") {
    return {
      headline: "File this in Grubhub Hub.",
      portalLabel: "Open Grubhub Restaurant Hub",
      portalUrl: "https://restaurant-hub.grubhub.com",
      steps: [
        "Log in as the restaurant.",
        "Open the order or payouts.",
        "Start a support request on that line.",
        "Paste this letter. Attach a photo if you have one.",
      ],
    };
  }
  if (platform === "bank") {
    return {
      headline: "Ask the processor, not DoorDash or Uber.",
      portalLabel: "Open your bank or processor",
      portalUrl: "",
      steps: [
        "Match the batch ID and amount to the deposit.",
        "If a credit already posted, stop. Don’t double-file.",
        "If it never landed, send this with the payout batch ID.",
      ],
    };
  }
  return {
    headline: "File this in DoorDash Merchant.",
    portalLabel: "Open DoorDash Merchant",
    portalUrl: "https://merchant.doordash.com",
    steps: [
      "Log in as the restaurant.",
      "Open Payments / error charges.",
      "Send it from the restaurant email.",
      "Paste this letter. Attach a photo if you have one.",
    ],
  };
}

function deskName(platform: MatchRecord["platform"]): string {
  if (platform === "uber_eats") return "Uber Eats Restaurant Support";
  if (platform === "grubhub") return "Grubhub Partner Support";
  if (platform === "bank") return "Payout Support";
  return "DoorDash Merchant Support";
}

function niceDate(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.slice(0, 10);
  }
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function discrepancyLabel(status: MatchRecord["status"]): string {
  switch (status) {
    case "unpaid_cancellation":
      return "Unpaid cancellation";
    case "short_pay":
      return "Short pay";
    case "fee_error":
      return "Fee error";
    case "unmatched_refund":
      return "Unmatched refund";
    case "deposit_short":
      return "Deposit short";
    default:
      return "Reconciliation follow-up";
  }
}

function owedCents(match: Pick<MatchRecord, "expectedCents" | "receivedCents" | "varianceCents">) {
  return Math.max(match.expectedCents - match.receivedCents, Math.abs(match.varianceCents), 0);
}

function story(input: {
  match: Pick<
    MatchRecord,
    "status" | "expectedCents" | "receivedCents" | "varianceCents" | "platform"
  >;
  pos?: PosOrder;
  delivery?: DeliveryItem;
  platform: string;
  ticketId: string;
}): string {
  const expected = formatCents(input.match.expectedCents);
  const received = formatCents(input.match.receivedCents);
  const amount = formatCents(owedCents(input.match));
  const ticket = input.ticketId;
  const orderId = input.delivery?.orderId ?? "this order";
  const reason = input.delivery?.adjustmentReason?.trim();
  const reasonBit = reason ? ` The payout note says “${reason}.”` : "";

  if (input.match.status === "unpaid_cancellation") {
    if (!input.pos) {
      return `Could you take a look at ${input.platform} order ${orderId}? It shows as canceled on the payout.${reasonBit} We expected ${expected} and the line paid ${received} (${amount} short). I only have the payout in front of me — if a courier had the food, I don't think that's on us, but I'll stand down if you have something that shows we caused a never-arrived.`;
    }
    return `Ticket ${ticket} was completed on our POS, so we made the food. ${input.platform} later marked ${orderId} canceled.${reasonBit} Expected ${expected}, payout shows ${received}. Could you take another look at the ${amount}? Happy to be wrong if that ticket shouldn't have been completed.`;
  }

  if (input.match.status === "fee_error") {
    return `Commission on ${orderId} doesn't match what we have on file.${reasonBit} Net should've been ${expected}; we got ${received} (${amount} off). Could you check the rate on that line? I might be reading it wrong.`;
  }

  if (input.match.status === "short_pay") {
    return `${input.platform} looks short on ${orderId}.${reasonBit} We expected ${expected} after commission and received ${received}. If there's an adjustment I'm missing, a pointer would help. Otherwise, could you look at the ${amount}?`;
  }

  if (input.match.status === "unmatched_refund") {
    const missingItem = /missing item|didn't receive all|incomplete order/i.test(reason ?? "");
    if (missingItem) {
      return `There's a missing-item take on ${orderId}.${reasonBit} Expected ${expected}, this line paid ${received}. I don't have item-level proof it left incomplete — if you do, I'll drop it. If not, could ${amount} come back?`;
    }
    if (!input.pos) {
      return `${input.platform} posted a refund or error charge on ${orderId}.${reasonBit} Expected ${expected}, paid ${received}. Could you share what authorized that, or put ${amount} back if it was in error?`;
    }
    return `A refund or error charge hit ${orderId}, but ticket ${ticket} is still completed on our side.${reasonBit} Expected ${expected}, received ${received}. If you've got the auth for that take, I'll take it. If not, could you look at restoring ${amount}?`;
  }

  if (input.match.status === "deposit_short") {
    return `The payout said ${expected} should hit the account. The deposit we see is ${received}. Could you confirm if ${amount} is still coming, or if there's an offset I'm not seeing?`;
  }

  return `We expected ${expected} and received ${received}. Could you take a look when you have a minute? I may be missing a line.`;
}

export function buildDisputeText(input: {
  match: Pick<
    MatchRecord,
    "status" | "expectedCents" | "receivedCents" | "varianceCents" | "platform"
  >;
  pos?: PosOrder;
  delivery?: DeliveryItem;
  location?: Location;
  contact?: ContactProfile;
}): string {
  const platformKey = input.match.platform;
  const platform = platformLabel(platformKey === "bank" ? "doordash" : platformKey);
  const orderId = input.delivery?.orderId ?? input.pos?.platformOrderId ?? "unknown";
  const ticketId = input.pos?.ticketId ?? "n/a";
  const amount = formatCents(owedCents(input.match));
  const storeName = input.location?.name ?? "[Business name]";
  const kind = discrepancyLabel(input.match.status);
  const orderDate = niceDate(input.delivery?.soldAt ?? input.pos?.ticketAt);

  const facts = [
    input.location ? `Store: ${storeName} (${formatStoreLine(input.location)})` : "Store: [Business name]",
    input.location ? `Address: ${formatStoreAddress(input.location)}` : null,
    `Platform: ${platform}`,
    `Order ID: ${orderId}`,
    input.delivery?.payoutBatchId ? `Payout: ${input.delivery.payoutBatchId}` : null,
    orderDate ? `Order date: ${orderDate}` : null,
  ].filter((line): line is string => Boolean(line));

  const evidence = [
    ticketId !== "n/a" ? `- POS ticket ${ticketId} (${input.pos?.status ?? "on file"})` : null,
    input.delivery?.orderId
      ? `- ${platform} order ${input.delivery.orderId}${input.delivery.payoutItemId ? ` / payout item ${input.delivery.payoutItemId}` : ""}`
      : null,
    input.delivery?.payoutBatchId ? `- Payout batch ${input.delivery.payoutBatchId}` : null,
    input.delivery?.adjustmentReason
      ? `- Reported adjustment: ${input.delivery.adjustmentReason}`
      : null,
    `- About ${amount} on the payout`,
  ].filter((line): line is string => Boolean(line));

  const ask =
    platformKey === "bank"
      ? "If a matching credit already posted, you can ignore this — I don't want to double-file."
      : `If it's easier to handle this in the ${platform} portal, that's perfect. I just wanted the order ID and numbers in one place.`;

  return [
    `Subject: Quick look — ${kind.toLowerCase()} on ${platform} order ${orderId}`,
    "",
    `Hi ${deskName(platformKey)},`,
    "",
    `Could someone take a look at this when you get a chance? It's ${amount} on order ${orderId}.`,
    "",
    ...facts,
    "",
    story({
      match: input.match,
      pos: input.pos,
      delivery: input.delivery,
      platform,
      ticketId,
    }),
    "",
    ask,
    "",
    evidence.length ? "What I have on my side:" : null,
    ...evidence,
    "",
    signatureBlock(input.contact ?? { name: "", title: "", phone: "", email: "" }, storeName),
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

export function disputeSubject(body: string): string {
  return subjectLine(body);
}
