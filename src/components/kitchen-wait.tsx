"use client";

const LINES = [
  "Plating the letter…",
  "Checking the ticket…",
  "Warming the oven…",
  "Wiping down the pass…",
  "Pulling the ticket from the rail…",
];

export function KitchenWait({
  busy,
  label,
}: {
  busy: boolean;
  label?: string;
}) {
  if (!busy) {
    return null;
  }
  const line = label ?? LINES[Math.floor(Date.now() / 800) % LINES.length];

  return (
    <div className="kitchen-wait" role="status" aria-live="polite">
      <div className="kitchen-wait__card">
        <p className="kitchen-wait__emoji" aria-hidden>
          <span className="kitchen-wait__steam">~</span>
          <span>🍔</span>
        </p>
        <p className="kitchen-wait__text">{line}</p>
      </div>
    </div>
  );
}
