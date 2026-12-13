import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: [
    "@tranki/core",
    "@tranki/db",
    "@tranki/parsers",
    "@tranki/ai",
  ],
};

export default withNextIntl(nextConfig);
