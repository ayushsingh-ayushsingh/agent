import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

const custom = Geist_Mono({
  variable: "--font-custom",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Joy | Chat UI",
  description: "Crafted by Ayush Singh",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${custom.variable} antialiased`}
        cz-shortcut-listen="true"
      >
        {children}
      </body>
    </html>
  );
}
