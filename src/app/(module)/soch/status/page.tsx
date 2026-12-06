import type { Metadata } from "next";
import Link from "next/link";
import { StatusForm } from "@/components/soch/StatusForm";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = { ...pageMetadata({ title: "Track a volunteer request", description: "Check the status of a volunteer request sent to SOCH.", path: "/soch/status" }), robots: { index: false } };

export default function SochStatus() {
  return (
    <div className="min-h-[70vh] bg-[#f5f3e9] px-5 py-16">
      <div className="mx-auto max-w-lg">
        <Link href="/soch" className="text-sm font-semibold text-[#204e54] underline">← SOCH Volunteer Reserve</Link>
        <h1 className="mt-4 text-3xl font-bold italic text-[#00449e]">Track a volunteer request</h1>
        <p className="mt-2 text-sm text-neutral-700">Enter the reference and tracking code SOCH gave you (they&apos;re also in the confirmation email).</p>
        <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <StatusForm />
        </div>
      </div>
    </div>
  );
}
