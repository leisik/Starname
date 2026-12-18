import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Footer from "@/components/Footer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Starname",
  description: "See a famous actor's photo and type their full name.",
  appleWebApp: { capable: true, title: "Starname", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  viewportFit: "cover",
  // Android: shrink the page when the keyboard opens. iOS is handled in Game.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="app-shell flex flex-col bg-background font-sans text-foreground">
        {children}
        <Footer />
      </body>
    </html>
  );
}
