import Stripe from "stripe";
import { membershipPlan } from "@/domain/setup";
import type { BillingStatus, Workspace, WorkspaceBilling } from "@/domain/types";
import { EMPTY_BILLING } from "@/domain/types";
import { appUrl, stripeEnabled, stripeSecretKey } from "@/lib/config";

let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeEnabled) {
    throw new Error("Stripe is not configured. Add STRIPE_SECRET_KEY (sk_test_…) first.");
  }
  if (!client) {
    client = new Stripe(stripeSecretKey);
  }
  return client;
}

export function membershipLineItems(storeCount: number) {
  const plan = membershipPlan(storeCount);
  const items: Stripe.Checkout.SessionCreateParams.LineItem[] = [
    {
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: plan.firstCents,
        recurring: { interval: "month" },
        product_data: { name: "Dishpute membership — first store" },
      },
    },
  ];
  if (plan.extra > 0) {
    items.push({
      quantity: plan.extra,
      price_data: {
        currency: "usd",
        unit_amount: plan.additionalCents,
        recurring: { interval: "month" },
        product_data: { name: "Dishpute membership — extra store" },
      },
    });
  }
  return { items, doors: plan.doors, amountCents: plan.amountCents };
}

export async function createMembershipCheckout(input: {
  ownerId: string;
  email?: string | null;
  storeCount: number;
  customerId?: string;
}) {
  const stripe = getStripe();
  const { items, doors } = membershipLineItems(input.storeCount);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: items,
    success_url: `${appUrl()}/dashboard/billing?checkout=ok`,
    cancel_url: `${appUrl()}/dashboard/billing?checkout=cancel`,
    customer: input.customerId || undefined,
    // Prefilling email makes Checkout open Link OTP ("Confirm it's you") first.
    // Keep Link in the method list; collect email on the Checkout form instead.
    client_reference_id: input.ownerId,
    allow_promotion_codes: true,
    billing_address_collection: "required",
    metadata: {
      ownerId: input.ownerId,
      storeCount: String(doors),
      kind: "membership",
      email: input.email || "",
    },
    subscription_data: {
      metadata: {
        ownerId: input.ownerId,
        storeCount: String(doors),
        kind: "membership",
      },
    },
  });
  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL.");
  }
  return session.url;
}

export async function createBillingPortal(customerId: string) {
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${appUrl()}/dashboard/billing`,
  });
  return session.url;
}

export function billingFromSubscription(
  current: WorkspaceBilling | undefined,
  subscription: Stripe.Subscription,
  extras: { customerId?: string; storeCount?: number } = {},
): WorkspaceBilling {
  const status = mapStripeStatus(subscription.status);
  return {
    ...EMPTY_BILLING,
    ...current,
    stripeCustomerId:
      extras.customerId ||
      (typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id) ||
      current?.stripeCustomerId,
    stripeSubscriptionId: subscription.id,
    status,
    storeCount: extras.storeCount ?? current?.storeCount,
  };
}

function mapStripeStatus(status: Stripe.Subscription.Status): BillingStatus {
  if (status === "active") return "active";
  if (status === "trialing") return "trialing";
  if (status === "past_due") return "past_due";
  if (status === "incomplete" || status === "incomplete_expired") {
    return "incomplete";
  }
  return "canceled";
}

export function withBilling(workspace: Workspace, billing: WorkspaceBilling): Workspace {
  return { ...workspace, billing };
}
