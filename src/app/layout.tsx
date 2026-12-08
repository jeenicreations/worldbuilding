import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PRIVATE SPACE — Encrypted Personal Vault",
  description: "Private personal digital vault.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#05020d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#04020a] text-white selection:bg-purple-500/40 selection:text-white overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
