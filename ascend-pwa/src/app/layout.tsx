import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ascend — turn tasks into tiers",
  description:
    "Upload, organize, and complete your tasks to earn XP, climb 25 tiers, keep your streak alive, and stay fueled by an endless stream of motivation.",
  applicationName: "Ascend",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Ascend",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/favicon.png", sizes: "64x64", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#06060b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="app-bg min-h-screen text-white antialiased [font-feature-settings:'ss01']">
        {children}
      </body>
    </html>
  );
}
