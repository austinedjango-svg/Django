import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Heartlink — meet with intention",
  description: "Meet people who share your interests and are looking for something real.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
