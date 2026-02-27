/** @type {import('next').NextConfig} */
const nextConfig = {
    // Allow pdf-parse and pdfjs-dist to work in server components without bundling
    serverExternalPackages: ["pdf-parse", "pdfjs-dist"],
    // Allow fetching from arxiv
    images: {
        remotePatterns: [{ protocol: "https", hostname: "arxiv.org" }],
    },
};

export default nextConfig;
