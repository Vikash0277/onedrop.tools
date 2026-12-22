import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Caveat, Patrick_Hand, Courier_Prime } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { GoogleAnalytics } from "@next/third-parties/google";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";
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
  metadataBase: SITE_URL,
  title: {
    default: "tooldrop — Free Online Tools",
    template: "%s | tooldrop",
  },
  applicationName: "tooldrop",
  description: SITE_DESCRIPTION,
  keywords: [
    "free online tools",
    "browser-based tools",
    "private online utilities",
    "JSON formatter",
    "QR code generator",
    "image converter",
    "PDF compressor",
    "GST calculator",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "tooldrop",
    title: "tooldrop — Free Online Tools",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "tooldrop — Free, private online tools",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "tooldrop — Free Online Tools",
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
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
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} ${caveat.variable} ${patrick.variable} ${courier.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "tooldrop",
              url: SITE_URL.toString(),
              description: SITE_DESCRIPTION,
            }).replace(/</g, "\\u003c"),
          }}
        />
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
        <GoogleAnalytics gaId="G-190F7R3C47" />
      </body>
    </html>
  );
}
