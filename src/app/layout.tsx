import type { Metadata, Viewport } from "next";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
import { Inter } from "next/font/google";
import "./globals.css";
import { PlayerProvider } from "@/components/PlayerProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = { title: "Vault.", description: "Music streaming" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <PlayerProvider>{children}</PlayerProvider>
      </body>
    </html>
  );
}
