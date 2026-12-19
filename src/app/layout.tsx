import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Correspondencia de Santa | NorthPoleOS v2.0",
  description:
    "Envía tu carta navideña al Ing. Santa Claus y recibe una postal personalizada desde el taller tech del Polo Norte.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased bg-[#fbf0f4] text-[#2a1829] selection:bg-[#9d174d]/15 selection:text-[#9d174d]">
        {children}
      </body>
    </html>
  );
}
