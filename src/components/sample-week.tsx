"use client";

import { exitSampleAction, loadDemoAction } from "@/app/(dashboard)/dashboard/actions";

export function SampleWeek({ preview }: { preview: boolean }) {
  if (preview) {
    return (
      <form action={exitSampleAction}>
        <button className="button button--primary" type="submit">
          Back to my stores
        </button>
      </form>
    );
  }

  return (
    <form
      action={loadDemoAction}
      onSubmit={(event) => {
        const ok = window.confirm(
          "Open the Good Burger sample week? Your stores and files stay as they are. Come back with Back to my stores.",
        );
        if (!ok) {
          event.preventDefault();
        }
      }}
    >
      <button className="button button--ghost" type="submit">
        Try sample week
      </button>
    </form>
  );
}
