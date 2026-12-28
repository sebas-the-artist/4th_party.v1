import { filingGuide } from "@/domain/disputes";
import type { MatchRecord } from "@/domain/types";

export function FilingGuide({ platform }: { platform: MatchRecord["platform"] }) {
  const guide = filingGuide(platform);

  return (
    <aside className="letter-callout">
      <p className="letter-callout__title">{guide.headline}</p>
      <ol className="filing-guide__steps">
        {guide.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {guide.portalUrl ? (
        <div className="letter-callout__actions">
          <a className="button button--primary" href={guide.portalUrl} target="_blank" rel="noreferrer">
            {guide.portalLabel}
          </a>
        </div>
      ) : null}
    </aside>
  );
}
