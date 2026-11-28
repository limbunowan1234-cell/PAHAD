import { Suspense } from "react";
import { DetailSkeleton, PostDetail, postMetadata, postStaticParams } from "@/components/site/posts";

export function generateStaticParams() {
  return postStaticParams("writing");
}

export function generateMetadata({ params }: PageProps<"/writings/[slug]">) {
  return postMetadata(params, "writing");
}

export default function Page({ params }: PageProps<"/writings/[slug]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PostDetail params={params} type="writing" />
    </Suspense>
  );
}
