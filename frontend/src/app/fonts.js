import localFont from "next/font/local";

// SUNDOWN design fonts, self-hosted from the design bundle's
// latin subsets (no external font requests at runtime).
export const dmSans = localFont({
  src: "./fonts/dm-sans-latin.woff2",
  variable: "--font-dm-sans",
  display: "swap",
  weight: "100 900"
});

export const barlowCondensed = localFont({
  src: "./fonts/barlow-condensed-700.woff2",
  variable: "--font-barlow-condensed",
  display: "swap",
  weight: "700"
});
