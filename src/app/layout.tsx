import type { Metadata } from "next";
import { Suspense } from "react";
import { Poppins } from "next/font/google";
import { RouteLoadingIndicator } from "@/components/shared/route-loading-indicator";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "GELA LMS: Log in to the site",
  description: "GELA Education Learning Management System",
  icons: {
    icon: "/seo/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} h-full`}>
      <body className="min-h-full flex flex-col"><Suspense fallback={null}><RouteLoadingIndicator /></Suspense>{children}</body>
    </html>
  );
}
