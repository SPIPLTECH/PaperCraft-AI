/** @type {import('next').NextConfig} */
export default {
  experimental: { serverComponentsExternalPackages: ["pdf-parse", "pdfkit", "fontkit", "mammoth", "tesseract.js", "pdfjs-dist", "@napi-rs/canvas", "mongoose"] },
  poweredByHeader: false,
  webpack: (config, { isServer }) => {
    // pdf.js runs in the browser to read uploaded books; its optional Node-only "canvas" dependency is not needed there.
    if (!isServer) config.resolve.alias = { ...config.resolve.alias, canvas: false };
    return config;
  },
};
