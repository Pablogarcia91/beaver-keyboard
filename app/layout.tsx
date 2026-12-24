import type { Metadata, Viewport } from "next";
import { Doto, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { BOOT_SCRIPT } from "@/lib/boot";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Dot-matrix numerals for the screen readout. */
const doto = Doto({
  variable: "--font-doto",
  weight: "800",
  subsets: ["latin"],
});

/** Vercel sets the production domain at build time; locally it is the dev server. */
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
  title: "Beaver Keyboard",
  description: "Digital synthesizer free. Let's create some cool vibes ;)",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎹</text></svg>",
  },
  openGraph: {
    title: "Beaver Keyboard",
    description: "Digital synthesizer free. Let's create some cool vibes ;)",
    images: [
      {
        url: "/beaver-keyboard-thumbnail.jpeg",
        width: 1200,
        height: 630,
        alt: "Beaver Keyboard - Digital Synthesizer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Beaver Keyboard",
    description: "Digital synthesizer free. Let's create some cool vibes ;)",
    images: ["/beaver-keyboard-thumbnail.jpeg"],
  },
};

/** Draw under the notch and home bar; the CSS keeps controls clear of them. */
export const viewport: Viewport = { viewportFit: "cover" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${doto.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
