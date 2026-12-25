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

/** Icons and the sharing image are the files beside this one: Next adds their tags. */
export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
  title: "Beaver Keyboard",
  description: "Digital synthesizer free. Let's create some cool vibes ;)",
  openGraph: {
    title: "Beaver Keyboard",
    description: "Digital synthesizer free. Let's create some cool vibes ;)",
  },
  twitter: {
    card: "summary_large_image",
    title: "Beaver Keyboard",
    description: "Digital synthesizer free. Let's create some cool vibes ;)",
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
