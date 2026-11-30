/** @type {import('next').NextConfig} */
export default {
  experimental: { serverComponentsExternalPackages: ["pdf-parse", "pdfkit", "fontkit", "mammoth", "tesseract.js", "pdfjs-dist", "@napi-rs/canvas", "mongoose"] },
  poweredByHeader: false,
};
