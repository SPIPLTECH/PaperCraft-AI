import "./globals.css"; import type { Metadata } from "next"; import { ToastProvider } from "@/components/ui";
export const metadata: Metadata = { title: "PaperCraft AI – Teacher's Assessment Studio", description: "AI-assisted question paper generation for teachers" };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en"><body><ToastProvider>{children}</ToastProvider></body></html>; }
