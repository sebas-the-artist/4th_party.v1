"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { saveDisputeAction } from "@/app/(dashboard)/dashboard/actions";
import { DisputeEvidence } from "@/components/dispute-evidence";
import { DisputeTools } from "@/components/dispute-tools";
import { KitchenWait } from "@/components/kitchen-wait";
import {
  applyEvidenceToLetter,
  buildDisputeText,
  disputeSubject,
  evidencePack,
  letterBlanks,
  stampSignature,
} from "@/domain/disputes";
import type {
  ContactProfile,
  DeliveryItem,
  Dispute,
  DisputeStatus,
  Location,
  MatchRecord,
  PosOrder,
} from "@/domain/types";
import { DISPUTE_STATUSES, disputeStatusLabel } from "@/domain/types";

export function DisputeLetterEditor({
  dispute,
  contact,
  businessName,
  match,
  pos,
  delivery,
  location,
}: {
  dispute: Dispute;
  contact: ContactProfile;
  businessName: string;
  match: Pick<MatchRecord, "status" | "expectedCents" | "receivedCents" | "varianceCents" | "platform">;
  pos?: PosOrder;
  delivery?: DeliveryItem;
  location?: Location;
}) {
  const [body, setBody] = useState(dispute.body);
  const [subject, setSubject] = useState(dispute.subject);
  const [toEmail, setToEmail] = useState(dispute.toEmail);
  const [evidenceNotes, setEvidenceNotes] = useState(dispute.evidenceNotes ?? "");
  const [busy, start] = useTransition();

  useEffect(() => {
    setBody(dispute.body);
    setSubject(dispute.subject);
    setToEmail(dispute.toEmail);
    setEvidenceNotes(dispute.evidenceNotes ?? "");
  }, [dispute.body, dispute.subject, dispute.toEmail, dispute.evidenceNotes, dispute.updatedAt]);

  const blanks = useMemo(() => letterBlanks(body), [body]);
  const hasContact = Boolean(contact.name || contact.title || contact.phone || contact.email);

  return (
    <>
      <KitchenWait busy={busy} label="Plating the letter…" />
      <aside className={`letter-callout ${blanks.length ? "" : "letter-callout--ok"}`}>
        <p className="letter-callout__title">You send this — not us.</p>
        <p className="letter-callout__text">
          Paste it in the app from the restaurant login. Paid? Status → Approved.
          They said no? Denied.
        </p>
        {blanks.length ? (
          <p className="letter-callout__blanks">Still blank: {blanks.join(" · ")}</p>
        ) : (
          <p className="letter-callout__text">Looks complete. Copy or open mail when you are ready.</p>
        )}
        <div className="letter-callout__actions">
          {hasContact ? (
            <button
              className="button button--ghost"
              type="button"
              onClick={() => setBody(stampSignature(body, contact, businessName))}
            >
              Fill from Settings
            </button>
          ) : (
            <Link className="button button--ghost" href="/dashboard/settings">
              Add your name in Settings
            </Link>
          )}
          <button
            className="button button--ghost"
            type="button"
            onClick={() => {
              start(async () => {
                await new Promise((resolve) => setTimeout(resolve, 500));
                const next = applyEvidenceToLetter(
                  buildDisputeText({
                    match,
                    pos,
                    delivery,
                    location,
                    contact,
                  }),
                  dispute.evidence ?? [],
                );
                setBody(next);
                setSubject(disputeSubject(next));
              });
            }}
          >
            Rewrite in plain English
          </button>
        </div>
      </aside>

      <form
        className="letter-form"
        action={(formData) => {
          start(async () => {
            await saveDisputeAction(formData);
          });
        }}
      >
        <div className="letter-stack">
          <input type="hidden" name="disputeId" value={dispute.id} />
          <div className="letter-field">
            <label htmlFor="letter-status">Status</label>
            <select id="letter-status" name="status" defaultValue={dispute.status}>
              {DISPUTE_STATUSES.map((status: DisputeStatus) => (
                <option key={status} value={status}>
                  {disputeStatusLabel(status)}
                </option>
              ))}
            </select>
          </div>
          <div className="letter-field">
            <label htmlFor="letter-to">To</label>
            <input
              id="letter-to"
              name="toEmail"
              value={toEmail}
              onChange={(event) => setToEmail(event.target.value)}
              placeholder="optional"
            />
          </div>
          <div className="letter-field">
            <label htmlFor="letter-subject">Subject</label>
            <input
              id="letter-subject"
              name="subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          </div>
          <div className="letter-field">
            <label htmlFor="letter-body">Letter</label>
            <textarea
              id="letter-body"
              className="letter-form__body"
              name="body"
              rows={10}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </div>
          <div className="letter-field">
            <label htmlFor="letter-note">Note for the file</label>
            <textarea
              id="letter-note"
              className="letter-form__note"
              name="evidenceNotes"
              rows={3}
              value={evidenceNotes}
              onChange={(event) => setEvidenceNotes(event.target.value)}
              placeholder="Bag photo, ticket screenshot…"
            />
          </div>
          <div className="letter-actions">
            <a className="button button--primary" href="#extra-evidence">
              Add more evidence
            </a>
            <button className="button button--ghost" type="submit">
              Save draft
            </button>
          </div>
        </div>
      </form>

      <DisputeEvidence dispute={dispute} />

      <DisputeTools
        matchId={dispute.matchId}
        subject={subject}
        body={`${body}${evidencePack({ evidenceNotes, evidence: dispute.evidence })}`}
        toEmail={toEmail}
        blocked={blanks.length > 0}
      />
    </>
  );
}
