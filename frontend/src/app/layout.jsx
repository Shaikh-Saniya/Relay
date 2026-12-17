
import "./global.css";

export const metadata = {
  title: "Exchango",
  description: "Connect with people through real-time conversations."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
