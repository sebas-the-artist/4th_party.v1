"use client";

import {
  addDisputeEvidenceAction,
  removeDisputeEvidenceAction,
} from "@/app/(dashboard)/dashboard/actions";
import { MAX_DISPUTE_EVIDENCE } from "@/domain/disputes";
import type { Dispute } from "@/domain/types";

export function DisputeEvidence({ dispute }: { dispute: Dispute }) {
  const files = dispute.evidence ?? [];
  const remaining = Math.max(MAX_DISPUTE_EVIDENCE - files.length, 0);

  return (
    <section className="evidence-block">
      <p className="metric-card__label">Extra evidence</p>
      <p className="page-header__text">
        Bag photos, POS screenshots, the payout line — anything they might ask
        for. Attach it here, then upload the same files in the platform ticket
        from your restaurant email.
      </p>
      {files.length > 0 ? (
        <ul className="evidence-grid">
          {files.map((item) => (
            <li key={item.id} className="evidence-card">
              {item.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.dataUrl} alt={item.name} />
              ) : (
                <p className="evidence-card__pdf">{item.name}</p>
              )}
              <p className="evidence-card__name">{item.name}</p>
              <div className="evidence-card__actions">
                <a className="button button--ghost" href={item.dataUrl} download={item.name}>
                  Download
                </a>
                <form action={removeDisputeEvidenceAction}>
                  <input type="hidden" name="disputeId" value={dispute.id} />
                  <input type="hidden" name="evidenceId" value={item.id} />
                  <button className="button button--ghost" type="submit">
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {remaining > 0 ? (
        <form className="letter-form" action={addDisputeEvidenceAction}>
          <input type="hidden" name="disputeId" value={dispute.id} />
          <label>
            Photos or PDFs
            <input
              name="files"
              type="file"
              accept="image/*,application/pdf"
              multiple
            />
          </label>
          <div className="ingest-form__footer">
            <button className="button button--ghost" type="submit">
              Add evidence
            </button>
          </div>
        </form>
      ) : (
        <p className="page-header__text">Four files is the cap. Remove one to add another.</p>
      )}
    </section>
  );
}
