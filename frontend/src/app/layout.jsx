import { dmSans, barlowCondensed } from "./fonts";

import "./global.css";

export const metadata = {
  title: "Exchango",
  description: "Connect with people through real-time conversations."
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${barlowCondensed.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
