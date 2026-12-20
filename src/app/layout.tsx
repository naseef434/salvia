import type { Metadata, Viewport } from "next";
import { Anek_Latin, Anek_Telugu, Noto_Nastaliq_Urdu } from "next/font/google";
import type { ReactNode } from "react";
import { Entrances } from "@/components/Entrances";
import "./globals.css";

// Anek is an Indian type family drawn for the country's scripts together, Latin and Telugu included.
const latin = Anek_Latin({ subsets: ["latin"], variable: "--font-latin" });
const telugu = Anek_Telugu({ subsets: ["telugu"], variable: "--font-telugu", preload: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-nastaliq", preload: false });
const title = "Salvia: stay in Hyderabad and see it with us", description = "Stay with Salvia in Hyderabad. Rooms, cars and a plan for every day, from people who know the city.";

export const metadata: Metadata = {
  metadataBase: new URL("https://salvia.world"), title, description,
  openGraph: { siteName: "Salvia", type: "website", title, description },
  robots: { index: false, follow: false }, // preview: remove when this goes live
};
export const viewport: Viewport = { themeColor: "#121212" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${telugu.variable} ${nastaliq.variable}`}>
      <body className="antialiased">
        <a href="#day" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
        {children}
        <Entrances />
      </body>
    </html>
  );
}
