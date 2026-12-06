"use client";

import { useActionState } from "react";
import { checkRequestStatus } from "@/app/actions/soch";

const input = "w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 font-mono text-sm uppercase text-neutral-900 focus:border-[#00449e] focus:outline-none focus:ring-2 focus:ring-[#00449e]/20";

export function StatusForm() {
  const [state, action, pending] = useActionState(checkRequestStatus, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-neutral-700">Reference</span>
        <input name="ref" required placeholder="SOCH-REQ-2026-0001" className={input} />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-neutral-700">Tracking code</span>
        <input name="code" required autoComplete="off" className={input} />
      </label>
      <button disabled={pending} className="w-full rounded-full bg-[#00449e] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-60">{pending ? "Checking…" : "Check status"}</button>
      {state && (
        <p role={state.ok ? "status" : "alert"} className={`whitespace-pre-line rounded-xl p-3 text-sm ${state.ok ? "bg-[#0ea34a]/10 text-[#0b5f2c]" : "bg-red-50 text-red-800"}`}>{state.message}</p>
      )}
    </form>
  );
}
