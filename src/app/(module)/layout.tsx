import { Suspense } from "react";
import { Footer } from "@/components/site/Footer";
import { SessionBar } from "@/components/site/SessionBar";
import { JsonLd, organizationJsonLd } from "@/components/site/JsonLd";
import { site } from "@/lib/site";

/**
 * FRAME, TATWA and Events: full-screen module pages. The main PAHAD header is left out; each page's own bar
 * (with a PAHAD home link) is the only heading. The footer stays, so the rest of the site is one tap away.
 */
export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={{
          "@graph": [
            organizationJsonLd,
            { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, publisher: { "@id": organizationJsonLd["@id"] }, inLanguage: "en-IN" },
          ],
        }}
      />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Suspense fallback={null}>
        <SessionBar />
      </Suspense>
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
