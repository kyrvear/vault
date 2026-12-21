import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PlayerProvider } from "@/components/PlayerProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  title: "Vault. — Stream & Share",
  description: "Independent music streaming & creator vault",
  appleWebApp: {
    capable: true,
    title: "Vault.",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`bg-bg text-white antialiased`}>
        <PlayerProvider>{children}</PlayerProvider>
      </body>
    </html>
  );
}
