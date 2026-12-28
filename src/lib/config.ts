export const PRODUCT_NAME = "Dishpute";

export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@dishpute.com";

/** Prefer `useClerkEnabled()` in client code. This can be stale if keys were added after a cached build. */
export const clerkPublishableKey =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? process.env.CLERK_PUBLISHABLE_KEY ?? "";

export const clerkEnabled = clerkPublishableKey.startsWith("pk_");

/** Local `next dev` can open the dashboard without Clerk. Vercel production cannot. */
export const showPublicDemo = process.env.NODE_ENV !== "production";

export const supabaseUrl =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const supabaseEnabled = Boolean(supabaseUrl && supabaseServiceKey);

export const stripeSecretKey = process.env.STRIPE_SECRET_KEY ?? "";
export const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
export const stripeEnabled = stripeSecretKey.startsWith("sk_");
export const stripeTestMode = stripeSecretKey.startsWith("sk_test_");

function withWww(url: string) {
  try {
    const parsed = new URL(url.includes("://") ? url : `https://${url}`);
    if (parsed.hostname === "dishpute.com") {
      parsed.hostname = "www.dishpute.com";
    }
    return parsed.origin;
  } catch {
    return url;
  }
}

export function appUrl() {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (explicit) {
    return withWww(explicit);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return withWww(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    return withWww(`https://${process.env.VERCEL_URL}`);
  }
  return "http://localhost:3000";
}
