import type Stripe from "stripe";

export function isPrivateOffshoreAgreement(
  subscription: Stripe.Subscription
): boolean {
  return (
    subscription.metadata?.private_terms_version === "2026-12-30-v1" &&
    subscription.metadata?.minimum_term_months === "3" &&
    subscription.metadata?.cancellation_notice_days === "30"
  );
}

function addCalendarMonths(timestamp: number, months: number): number {
  const date = new Date(timestamp * 1000);
  const day = date.getUTCDate();

  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);

  const lastDay = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    0
  )).getUTCDate();

  date.setUTCDate(Math.min(day, lastDay));

  return Math.floor(date.getTime() / 1000);
}

export function offshoreCancellationDate(
  subscription: Stripe.Subscription,
  requestedAt = Math.floor(Date.now() / 1000)
): number | null {
  if (!isPrivateOffshoreAgreement(subscription)) {
    return null;
  }

  const start = subscription.start_date;

  if (!Number.isSafeInteger(start) || start <= 0) {
    throw new Error("Membership agreement start date requires review.");
  }

  const minimumTermEnd = addCalendarMonths(start, 3);
  const noticeEnd = requestedAt + 30 * 86400;

  return Math.max(minimumTermEnd, noticeEnd);
}
