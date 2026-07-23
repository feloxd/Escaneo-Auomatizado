import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sequelize", "mysql2", "tesseract.js", "pdfjs-dist", "@napi-rs/canvas"],
};

export default nextConfig;
