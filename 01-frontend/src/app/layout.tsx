import type { Metadata, Viewport } from "next";
import { Kalam, Source_Sans_3, Zilla_Slab } from "next/font/google";
import "./globals.css";

// Slab untuk judul dan jam (rasa buku nota), sans yang jelas untuk isi, tulisan tangan hanya di kotak Siapkan.
const judul = Zilla_Slab({ subsets: ["latin"], weight: ["600", "700"], variable: "--f-judul" });
const isi = Source_Sans_3({ subsets: ["latin"], variable: "--f-isi" });
const tulis = Kalam({ subsets: ["latin"], weight: "700", variable: "--f-tulis" });

export const metadata: Metadata = {
  title: "PO Sate Beringin",
  description: "Catat pesanan pre-order Sate Beringin Pak Mail, urut tanggal dan jam ambil, lengkap dengan pengingat.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6efe3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${judul.variable} ${isi.variable} ${tulis.variable}`}>
      <body>{children}</body>
    </html>
  );
}
