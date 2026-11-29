import { Cinzel, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { JsonLd, organizationJsonLd } from "@/components/site/JsonLd";
import { site } from "@/lib/site";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["500", "600", "700"], style: ["normal", "italic"], display: "swap" });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["600", "700", "800", "900"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

/** The home page has its own header and footer (the landing design); every other page keeps the site layout. */
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${cormorant.variable} ${jakarta.variable} ${cinzel.variable}`}>
      <JsonLd
        data={{
          "@graph": [
            organizationJsonLd,
            { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, publisher: { "@id": organizationJsonLd["@id"] }, inLanguage: "en-IN" },
          ],
        }}
      />
      {children}
    </div>
  );
}
