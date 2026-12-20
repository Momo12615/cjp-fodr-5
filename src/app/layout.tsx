import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

// Police de la charte CJP
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Certificats CJP", template: "%s · CJP" },
  description: "Inscriptions aux formations et certificats du Club des Jeunes Programmeurs",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-outfit">{children}</body>
    </html>
  );
}
