import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aetheris Technologies | RHCSA Simulator",
  description: "Browser-based RHCSA exam preparation. Practice real Red Hat Linux administration commands in a fully simulated virtual terminal environment.",
  keywords: ["RHCSA", "Linux", "Red Hat", "terminal", "practice", "exam prep", "simulator"],
  authors: [{ name: "Noah Alexander" }],
  openGraph: {
    title: "RHCSA Simulator",
    description: "Practice Red Hat Linux administration in your browser. No VM required.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
