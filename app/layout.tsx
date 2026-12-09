import type { Metadata, Viewport } from "next";
import "./styles/style.css";
import "./styles/cards.css";
import "./styles/treasure.css";
import "./styles/packs.css";
import "./styles/shop.css";
import "./styles/daily.css";
import "./styles/credits.css";
import "./styles/song-modal.css";
import "./styles/center-stage.css";
import "./styles/polish.css";
import "./styles/my-cards.css";
import "./styles/pause-finish.css";
import "./styles/gameplay.css";
import "./styles/song-duration.css";
import "./styles/intro-transitions.css";
import "./styles/mods.css";
import "./styles/controller.css";

export const metadata: Metadata = {
  title: "JEKETI RHYTHM",
  // File ikon ada di public/ (favicon.ico, favicon-32.png, icon-192.png, apple-touch-icon.png)
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent" },
  other: { "mobile-web-app-capable": "yes" },
};

// app/game/legacy/boot.js switches this to a fixed 1920px viewport on landscape phones.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#2f5a40",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Muat gambar layar judul lebih awal supaya intro tidak menunggu gambar */}
        <link rel="preload" as="image" href="/images/title.gif" />
        <link rel="preload" as="image" href="/images/play.gif" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=M+PLUS+Rounded+1c:wght@800;900&family=Fredoka:wght@600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}