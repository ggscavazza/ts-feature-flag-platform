import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Feature Flag Console PWA",
  description: "Next.js App Router PWA console for ts-feature-flag-platform",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#020617", color: "#f8fafc" }}>
        {children}
      </body>
    </html>
  );
}
