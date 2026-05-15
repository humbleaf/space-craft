import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "M3 - Masters of Orion II",
  description: "4X space strategy with React Testing",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-black text-white overflow-hidden">{children}</body>
    </html>
  );
}
