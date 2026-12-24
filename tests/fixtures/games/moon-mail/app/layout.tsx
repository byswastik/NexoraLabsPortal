import type { Metadata } from "next";
import { Press_Start_2P, Geist } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { GameProvider } from "./components/game-state";
import "./globals.css";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-pixel" });
const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = { title: "Moon Mail", description: "Bring letters to the moon" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pixel.variable} dark`}>
      <body className={`${geist.className} antialiased`}>
        <GameProvider>{children}</GameProvider>
        <Analytics />
      </body>
    </html>
  );
}
