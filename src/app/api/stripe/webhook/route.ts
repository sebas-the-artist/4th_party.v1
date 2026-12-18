import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { EMPTY_BILLING } from "@/domain/types";
import { stripeWebhookSecret } from "@/lib/config";
import { billingFromSubscription, getStripe } from "@/lib/stripe";
import { loadWorkspace, saveWorkspace } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripe = getStripe();
  const signature = request.headers.get("stripe-signature");
  if (!signature || !stripeWebhookSecret) {
    return NextResponse.json({ error: "Missing Stripe webhook secret." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const ownerId = session.client_reference_id || session.metadata?.ownerId;
    if (ownerId && session.subscription) {
      const subscription = await stripe.subscriptions.retrieve(String(session.subscription));
      await persist(ownerId, subscription, {
        customerId: String(session.customer || ""),
        storeCount: Number(session.metadata?.storeCount || 0) || undefined,
      });
    }
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    const ownerId = subscription.metadata?.ownerId;
    if (ownerId) {
      await persist(ownerId, subscription);
    }
  }

  return NextResponse.json({ received: true });
}

async function persist(
  ownerId: string,
  subscription: Stripe.Subscription,
  extras: { customerId?: string; storeCount?: number } = {},
) {
  const workspace = await loadWorkspace(ownerId);
  const billing = billingFromSubscription(workspace.billing ?? EMPTY_BILLING, subscription, extras);
  await saveWorkspace({ ...workspace, billing });
}
