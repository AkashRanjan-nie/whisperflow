import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SARA - Voice-First AI Companion for Seniors",
  description: "Voice-first AI action agent for Indian senior citizens (60+)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
