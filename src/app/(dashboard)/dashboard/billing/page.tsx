import Link from "next/link";
import {
  openBillingPortalAction,
  startMembershipCheckoutAction,
} from "@/app/(dashboard)/dashboard/actions";
import { recoveryTotals } from "@/domain/recovery";
import {
  DISPUTE_WINDOW_DAYS,
  MEMBERSHIP_ADDITIONAL_CENTS,
  MEMBERSHIP_FIRST_CENTS,
  RECOVERY_FEE_BPS,
  membershipCents,
  recoveryFeeCents,
} from "@/domain/setup";
import { formatCents } from "@/domain/money";
import { stripeEnabled, stripeTestMode } from "@/lib/config";
import { getScopedWorkspace } from "@/lib/workspace";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const params = await searchParams;
  const { workspace } = await getScopedWorkspace();
  const count = Math.max(
    workspace.locations.filter((location) => location.billingActive).length,
    workspace.locations.length,
    1,
  );
  const { claimed, confirmed } = recoveryTotals(workspace.matches);
  const membership = membershipCents(count);
  const recoveryFee = recoveryFeeCents(confirmed);
  const estimated = membership + recoveryFee;
  const billing = workspace.billing;
  const live = billing?.status === "active" || billing?.status === "trialing";

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="page-header__kicker">Billing</p>
          <h1 className="page-header__title">How Dishpute gets paid</h1>
          <p className="page-header__text">
            First store {formatCents(MEMBERSHIP_FIRST_CENTS)} / month. Each extra
            store {formatCents(MEMBERSHIP_ADDITIONAL_CENTS)}. Plus {RECOVERY_FEE_BPS / 100}%
            of recoveries a later payout file confirms.
            {stripeTestMode ? " Stripe is in test mode — use card 4242 4242 4242 4242." : null}
            {!stripeEnabled ? " Add STRIPE_SECRET_KEY to turn the button on." : null}
          </p>
        </div>
      </header>

      {params.checkout === "ok" ? (
        <p className="win-note" role="status">
          Checkout finished. Stripe will mark this account active after the webhook lands.
        </p>
      ) : null}
      {params.checkout === "cancel" ? (
        <p className="page-header__text" role="status">
          Checkout canceled. Nothing was charged.
        </p>
      ) : null}

      <div className="metric-grid">
        <article className="metric-card">
          <p className="metric-card__label">Stores on the account</p>
          <p className="metric-card__value">{workspace.locations.length}</p>
        </article>
        <article className="metric-card">
          <p className="metric-card__label">Membership this month</p>
          <p className="metric-card__value money">{formatCents(membership)}</p>
        </article>
        <article className="metric-card">
          <p className="metric-card__label">Confirmed · billable 10%</p>
          <p className="metric-card__value money">{formatCents(confirmed)}</p>
        </article>
        <article className="metric-card">
          <p className="metric-card__label">Stripe</p>
          <p className="metric-card__value">{live ? "Active" : billing?.status ?? "Off"}</p>
        </article>
      </div>

      <article className="note-card section">
        <p className="metric-card__label">Start membership</p>
        <p className="page-header__text">
          {count === 1
            ? `${formatCents(MEMBERSHIP_FIRST_CENTS)} / month for the first store.`
            : `${formatCents(membership)} / month for ${count} stores (${formatCents(MEMBERSHIP_FIRST_CENTS)} + ${count - 1} × ${formatCents(MEMBERSHIP_ADDITIONAL_CENTS)}).`}
          {" "}
          The 10% is scored here. It is not charged on this first checkout — membership is the floor.
        </p>
        {stripeEnabled ? (
          <div className="page-header__actions">
            <form action={startMembershipCheckoutAction}>
              <button className="button button--primary" type="submit">
                {live ? "Update membership in Stripe" : "Pay membership"}
              </button>
            </form>
            {billing?.stripeCustomerId ? (
              <form action={openBillingPortalAction}>
                <button className="button button--ghost" type="submit">
                  Manage card / cancel
                </button>
              </form>
            ) : null}
          </div>
        ) : (
          <p className="page-header__text">
            Stripe keys are not on this environment. Add <code>STRIPE_SECRET_KEY</code> (test key
            starts with <code>sk_test_</code>) locally and on Vercel, plus{" "}
            <code>STRIPE_WEBHOOK_SECRET</code> after you add the webhook.
          </p>
        )}
      </article>

      <article className="note-card section">
        <p className="metric-card__label">Franchise ladder</p>
        <p className="page-header__text">
          Store 1 is {formatCents(MEMBERSHIP_FIRST_CENTS)}. Store 2, 3, 12 are{" "}
          {formatCents(MEMBERSHIP_ADDITIONAL_CENTS)} each. Recovery fee stays{" "}
          {RECOVERY_FEE_BPS / 100}% of confirmed wins — billed later, not in this checkout.
        </p>
      </article>

      <article className="note-card section">
        <p className="metric-card__label">If they ghost us</p>
        <p className="page-header__text">
          Membership is the invoice. Bank files and “I got it back” taps never gate that bill.
          Cancel in the Stripe portal, letters go dark later — not today, while we are still wiring
          this.
        </p>
      </article>

      <article className="note-card section">
        <p className="metric-card__label">This period</p>
        <p className="page-header__text">
          Membership {formatCents(membership)} + confirmed recovery fee{" "}
          {formatCents(recoveryFee)} = <strong className="money">{formatCents(estimated)}</strong>
        </p>
        <p className="page-header__text">
          Claimed {formatCents(claimed)} is merchant-tap only and is not billed. Platforms give
          about {DISPUTE_WINDOW_DAYS} days to fight a clawback.
        </p>
        <Link className="button button--ghost" href="/dashboard/disputes">
          Open disputes
        </Link>
      </article>
    </section>
  );
}
