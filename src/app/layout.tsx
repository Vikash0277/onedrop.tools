import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Caveat, Patrick_Hand, Courier_Prime } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });
const patrick = Patrick_Hand({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-patrick",
});
const courier = Courier_Prime({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-courier",
});

export const metadata: Metadata = {
  title: "OneDrop — Browser-First All-in-One Utility Suite",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
  },
  description:
    "Fast, private, 100% client-side developer, business, and everyday utilities: GST Invoice Generator, JSON Formatter, QR Generator, Image Converter, PDF Compressor, and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} ${caveat.variable} ${patrick.variable} ${courier.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute h-0 w-0 overflow-hidden"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <filter id="pencil-wobble" x="-8%" y="-8%" width="116%" height="116%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.8"
                numOctaves="1"
                seed="7"
                result="grain"
              />
              <feDisplacementMap in="SourceGraphic" in2="grain" scale="0.65" />
            </filter>
          </defs>
        </svg>
        <ThemeProvider
          attribute="class"
          themes={["light", "dark", "sketch"]}
          defaultTheme="sketch"
          enableSystem={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
