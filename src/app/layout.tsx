import type { Metadata } from "next";
import localFont from "next/font/local";
import { PRE_PAINT_SCRIPT } from "@/lib/site";
import "./globals.css";

// Schibsted Grotesk and Nanum Pen Script, both under the SIL Open Font License. They live in the
// project, so a build never depends on reaching Google Fonts.
const grotesk = localFont({
  src: "../assets/fonts/schibsted-grotesk.woff2",
  weight: "400 900",
  variable: "--font-grotesk",
});

/** Only a few words in How I think, so it does not hold up the first screen */
const groteskItalic = localFont({
  src: "../assets/fonts/schibsted-grotesk-italic.woff2",
  weight: "400 900",
  style: "italic",
  variable: "--font-grotesk-italic",
  preload: false,
});

/** The handwriting under the instant photo */
const pen = localFont({
  src: "../assets/fonts/nanum-pen-script.woff2",
  weight: "400",
  variable: "--font-pen",
  preload: false,
});

const title = "Maleek Taiwo | UI/UX designer and website developer";
const description =
  "I combine thoughtful design with precise development to create websites that feel effortless to use and deliver real business value. Based in Lagos, Nigeria.";

export const metadata: Metadata = {
  metadataBase: new URL("https://maleektaiwo.vercel.app"),
  title,
  description,
  authors: [{ name: "Maleek Taiwo" }],
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Maleek Taiwo",
    locale: "en_US",
    type: "website",
  },
  twitter: { card: "summary", title, description, creator: "@_MasterMal" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The script below changes <html> before React arrives, so its attributes are not compared.
    <html
      lang="en"
      data-theme="dark"
      className={`${grotesk.variable} ${groteskItalic.variable} ${pen.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
