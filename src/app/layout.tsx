import localFont from "next/font/local";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/noto-serif-ethiopic/400.css";
import "./globals.css";

const boska = localFont({ variable: "--font-boska", display: "swap", src: [{ path: "./fonts/boska-400.woff2", weight: "400" }, { path: "./fonts/boska-500.woff2", weight: "500" }] });
const switzer = localFont({ variable: "--font-switzer", display: "swap", src: [{ path: "./fonts/switzer-400.woff2", weight: "400" }, { path: "./fonts/switzer-500.woff2", weight: "500" }, { path: "./fonts/switzer-600.woff2", weight: "600" }] });
export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://sadis.us.ci"),
  title: "Sadis",
  description: "Sadis is a hotel in Addis Ababa. See rooms and suites, check dates and book online.",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${boska.variable} ${switzer.variable}`}>
      <body style={{ margin: 0, background: "#fff", color: "#1C1B18" }}>
        {process.env.NEXT_PUBLIC_DEMO === "1" && <div className="demo">Demo site for a fictional hotel. No real bookings.</div>}
        {children}
      </body>
    </html>
  );
}
