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
  allowedDevOrigins
};

export default nextConfig;
