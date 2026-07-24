import type { NextConfig } from "next";

function hostFromUrl(value: string | undefined) {
  if (!value) return null;
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
}

const allowedDevOrigins = [
  hostFromUrl(process.env.APP_PUBLIC_URL),
  hostFromUrl(process.env.NEXTAUTH_URL)
].filter((origin): origin is string => Boolean(origin));

const nextConfig: NextConfig = {
  allowedDevOrigins,
  experimental: {
    // Student photos are validated at 5 MB in the server action. Leave room
    // for the multipart fields that Next.js includes alongside the file.
    serverActions: {
      bodySizeLimit: "6mb"
    }
  }
};

export default nextConfig;
