import type { Metadata } from "next";
import { CheckCircle2, Newspaper, ShieldCheck } from "lucide-react";
import { NewsForm } from "@/components/site/forms";
import { PageHero } from "@/components/site/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Send us your news",
  description: "Tell PAHAD what is happening in your village, ward or town. Checked stories are shared with Khabar Darjeeling and other media partners.",
  path: "/submit-news",
});

const STEPS = [
  { icon: Newspaper, title: "You send the story", text: "What happened, where and when, with photos if you have them." },
  { icon: ShieldCheck, title: "PAHAD checks it", text: "Our team reviews every story and may call you to confirm the details." },
  { icon: CheckCircle2, title: "It reaches readers", text: "Checked stories go to Khabar Darjeeling and our other media partners." },
];

/** pahad.org/submit-news: the public news portal. Stories are reviewed in Admin → News Submissions. */
export default function SubmitNewsPage() {
  return (
    <>
      <PageHero page="news" eyebrow="Community news desk" title="Send us your news." intro="Something happening in your village, ward or town? Tell PAHAD. Checked stories are shared with our news partner Khabar Darjeeling and other media outlets." />
      <section className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_340px]">
        <div className="rounded-[var(--radius-card)] border border-line bg-white p-6 sm:p-8">
          <NewsForm />
        </div>
        <aside className="space-y-6">
          <div className="rounded-[var(--radius-card)] bg-sand p-6">
            <h2 className="text-xl font-medium text-teal">How it works</h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-coral-700" aria-hidden />
                  <span><span className="block font-semibold text-ink">{title}</span><span className="text-sm text-muted">{text}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <p className="rounded-[var(--radius-card)] border border-line p-5 text-sm leading-relaxed text-muted">
            In an emergency, call <strong className="text-ink">112</strong> first. This desk is for news, not urgent help.
          </p>
        </aside>
      </section>
    </>
  );
}
