"use client";

import { REPLAY_EVENT } from "@/lib/site";

export function ReplayButton({ className }: { className: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(REPLAY_EVENT))}
    >
      Replay the entrance
    </button>
  );
}
