import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole site is ready-made files in /out. The contact form's sender is in /functions.
  output: "export",
  // Every picture is already a small WebP at the size it is shown, so nothing is resized (or metered) per visit.
  images: { unoptimized: true },
  // The development badge sits on top of the "Come in" button. Errors still show.
  devIndicators: false,
};

export default nextConfig;
