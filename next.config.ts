import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  rewrites: async () => {
    return [
      {
        source: "/((?!api|_next/static|_next/image|favicon.ico|robots.txt).*)",
        destination: "/shell",
      },
    ];
  },
};

export default nextConfig;