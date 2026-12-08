import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import "./globals.css";

const mona = Mona_Sans({
  variable: "--font-mona",
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nordstar Cargo | 26 ft box trucks with liftgate, nationwide",
  description:
    "Nordstar Cargo moves freight for shippers and freight brokers across the United States in 26 ft straight box trucks with hydraulic liftgates and pallet jacks on board.",
  openGraph: {
    title: "Nordstar Cargo",
    description:
      "26 ft box trucks with hydraulic liftgates. Local, regional and nationwide freight for shippers and brokers.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fcfcfd",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={mona.variable}>
      <body>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
