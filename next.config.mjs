const isGitHubPages = process.env.GITHUB_PAGES === "true";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // GitHub Pages publishes this repository under /support_MS.
  ...(isGitHubPages ? { basePath: "/support_MS" } : {}),
  // Export each route as a directory with an index.html for direct navigation.
  output: "export",
  trailingSlash: true,
  // Static export does not include the Next.js image optimization server.
  images: { unoptimized: true },
  allowedDevOrigins: ["*.e2b.app", "3000-inn9uc1v91y8awlr6rghp.e2b.app"],
};

export default nextConfig;
