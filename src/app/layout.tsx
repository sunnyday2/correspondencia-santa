import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "La Correspondencia de Ded Moroz | Oficina Postal de Veliki Ústiug",
  description:
    "Envía tu carta invernal a Veliki Ústiug y recibe al instante una postal de respuesta de Ded Moroz.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col selection:bg-[#8B1A1A]/15 selection:text-[#0B0B0D]">
        {children}
      </body>
    </html>
  );
}
