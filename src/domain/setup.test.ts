import assert from "node:assert/strict";
import test from "node:test";
import {
  DISPUTE_WINDOW_DAYS,
  MEMBERSHIP_ADDITIONAL_CENTS,
  MEMBERSHIP_FIRST_CENTS,
  disputeDaysLeft,
  membershipCents,
  membershipPlan,
} from "./setup";

test("first store is $39, each extra is $29", () => {
  assert.equal(membershipCents(0), 0);
  assert.equal(membershipCents(1), MEMBERSHIP_FIRST_CENTS);
  assert.equal(membershipCents(2), MEMBERSHIP_FIRST_CENTS + MEMBERSHIP_ADDITIONAL_CENTS);
  assert.equal(membershipCents(3), MEMBERSHIP_FIRST_CENTS + 2 * MEMBERSHIP_ADDITIONAL_CENTS);
});

test("checkout plan always bills at least one store", () => {
  const one = membershipPlan(1);
  assert.equal(one.extra, 0);
  assert.equal(one.amountCents, 3900);
  const three = membershipPlan(3);
  assert.equal(three.extra, 2);
  assert.equal(three.amountCents, 3900 + 2900 * 2);
});

test("dispute window counts down from 30 days", () => {
  const start = "2026-10-01T00:00:00.000Z";
  const now = Date.parse("2026-10-11T00:00:00.000Z");
  assert.equal(disputeDaysLeft(start, now), DISPUTE_WINDOW_DAYS - 10);
});
