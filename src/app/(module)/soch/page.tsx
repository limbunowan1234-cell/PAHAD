import type { Metadata } from "next";
import { Philosopher } from "next/font/google";
import { SochPage } from "@/components/soch/SochPage";
import { getSochPublic } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { SOCH, VR_AGE_GROUPS, VR_AVAILABILITY, VR_DISTRICTS, VR_INTERESTS, VR_LANGUAGES, VR_ORG_CATEGORIES, VR_SKILLS } from "@/lib/soch";

const philosopher = Philosopher({ variable: "--font-soch", subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap" });

export const metadata: Metadata = pageMetadata({
  title: "SOCH Volunteer Reserve",
  description: `${SOCH.tagline} Join PAHAD's Volunteer Reserve, or request volunteers for your programme. SOCH: ${SOCH.directorate}.`,
  path: SOCH.path,
});

export default async function Soch() {
  const data = await getSochPublic();
  return (
    <div className={philosopher.variable}>
      <SochPage
        data={data}
        options={{
          districts: [...VR_DISTRICTS],
          skills: Object.entries(VR_SKILLS),
          interests: Object.entries(VR_INTERESTS),
          availability: Object.entries(VR_AVAILABILITY),
          languages: [...VR_LANGUAGES],
          ageGroups: [...VR_AGE_GROUPS],
          orgCategories: [...VR_ORG_CATEGORIES],
        }}
      />
    </div>
  );
}
