"use client";

import { useTransition } from "react";
import {
  addDisputeEvidenceAction,
  removeDisputeEvidenceAction,
} from "@/app/(dashboard)/dashboard/actions";
import { KitchenWait } from "@/components/kitchen-wait";
import { MAX_DISPUTE_EVIDENCE } from "@/domain/disputes";
import type { Dispute } from "@/domain/types";

export function DisputeEvidence({ dispute }: { dispute: Dispute }) {
  const files = dispute.evidence ?? [];
  const remaining = Math.max(MAX_DISPUTE_EVIDENCE - files.length, 0);
  const [busy, start] = useTransition();

  return (
    <section className="evidence-block" id="extra-evidence">
      <KitchenWait busy={busy} label="Tucking the photo in the ticket…" />
      <p className="metric-card__label">Extra evidence</p>
      <p className="page-header__text">
        Photos or a payout screenshot. We add a line to the letter. You still
        attach the files in their portal.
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
                <form
                  action={(formData) => {
                    start(async () => {
                      await removeDisputeEvidenceAction(formData);
                    });
                  }}
                >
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
        <form
          className="letter-form"
          action={(formData) => {
            start(async () => {
              await addDisputeEvidenceAction(formData);
            });
          }}
        >
          <div className="letter-stack">
            <input type="hidden" name="disputeId" value={dispute.id} />
            <div className="letter-field">
              <label htmlFor="evidence-files">Photos or PDFs</label>
              <input
                id="evidence-files"
                name="files"
                type="file"
                accept="image/*,application/pdf"
                multiple
              />
            </div>
            <div className="letter-actions">
              <button className="button button--primary" type="submit">
                Add more evidence
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="page-header__text">Four files is the cap. Remove one to add another.</p>
      )}
    </section>
  );
}
