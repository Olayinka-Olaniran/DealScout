import type { Metadata } from "next";
import React from "react";
import "./globals.css";
import { GlobalDrawers } from "@/components/GlobalDrawers";

export const metadata: Metadata = {
  title: "DealScout — Jumia, Jiji, Slot, 3CHUB & PayPorte Price Comparison",
  description: "Compare prices, condition (new vs used/pre-owned) and review quality across Jumia, Jiji, Slot, 3CHUB and PayPorte. Direct links to live listings.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 antialiased text-gray-900">
        {children}
        <GlobalDrawers />
      </body>
    </html>
  );
}
