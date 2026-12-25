import "./globals.css";
export const metadata = { title: "Sadis" };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Noto+Serif+Ethiopic:wght@400&family=Inter:wght@400;500&display=swap" />
      </head>
      <body style={{ margin: 0, background: "#F6F0E4", color: "#2A1F17" }}>
        {process.env.NEXT_PUBLIC_DEMO === "1" && <div className="demo">Demo site for a fictional hotel. No real bookings.</div>}
        {children}
      </body>
    </html>
  );
}
