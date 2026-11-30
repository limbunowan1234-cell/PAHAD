import type { NextConfig } from "next";

const r2Host = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL).hostname : undefined;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Vercel Blob public stores
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      // Google Drive images (share links are converted to this address)
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      // YouTube video thumbnails (the player itself loads from youtube-nocookie.com on click)
      { protocol: "https", hostname: "i.ytimg.com" },
      // Khabar Darjeeling article photos (headlines on the News page)
      { protocol: "https", hostname: "khabardarjeeling.in" },
      { protocol: "https", hostname: "khabar-worker.limbunowan1234.workers.dev" },
      ...(r2Host ? [{ protocol: "https" as const, hostname: r2Host }] : []),
    ],
  },
  async redirects() {
    // Send every other address to the main domain, keeping the path.
    const aliases = ["www.pahad.org", "pahad-official.vercel.app", "pahad-delta.vercel.app"];
    const moved = [
      { source: "/news/from-dsscolony-to-pahad", destination: "/news/pahad-and-dsscolony-shared-history", permanent: true },
      // FRAME is the one home for media and every video; TATWA for all written content.
      { source: "/films", destination: "/frame#films", permanent: true },
      { source: "/media", destination: "/frame", permanent: true },
      { source: "/videos", destination: "/frame#films", permanent: true },
      { source: "/writings", destination: "/tatwa", permanent: true },
      { source: "/library", destination: "/tatwa", permanent: true },
      // Knowledge & Research was the same list of resources as TATWA: one page now.
      { source: "/knowledge", destination: "/tatwa", permanent: true },
    ];
    return [...moved, ...aliases.map((host) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: "https://pahad.org/:path*",
      permanent: true,
    }))];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // PAHAD+ gate: the organiser scans E-Pass QR codes with the camera (this page only; later rules override).
        source: "/plus/checkin/:id",
        headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" }],
      },
      {
        // Android app downloads (PAHAD.apk, PAHAD-Admin.apk).
        source: "/downloads/:file",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: "attachment" },
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
