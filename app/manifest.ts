import type { MetadataRoute } from "next";

const icon = (size: number, purpose: "any" | "maskable") => ({
  src: `/icon-${size}.png`,
  sizes: `${size}x${size}`,
  type: "image/png",
  purpose,
});

/** The name and icon phones use on the home screen. It still opens in the browser. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Beaver Keyboard",
    short_name: "Beaver",
    description: "Digital synthesizer free. Let's create some cool vibes ;)",
    start_url: "/",
    display: "browser",
    background_color: "#0b0c0d",
    theme_color: "#0b0c0d",
    icons: [icon(192, "any"), icon(512, "any"), icon(512, "maskable")],
  };
}
