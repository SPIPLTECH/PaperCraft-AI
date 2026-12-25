// Keeps public/pdfjs/pdf.worker.min.js the same version as the installed pdfjs-dist (used to read books in the browser).
import { copyFileSync, mkdirSync } from "fs";
mkdirSync("public/pdfjs", { recursive: true });
copyFileSync("node_modules/pdfjs-dist/build/pdf.worker.min.js", "public/pdfjs/pdf.worker.min.js");
