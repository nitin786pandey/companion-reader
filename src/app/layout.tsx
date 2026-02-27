import type { Metadata } from "next";
import { Literata, Onest } from "next/font/google";
import "./globals.css";

const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
});

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Companion Reader",
  description: "A refined reading instrument for research papers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${literata.variable} ${onest.variable} antialiased h-screen overflow-hidden`}>
        {children}
      </body>
    </html>
  );
}
