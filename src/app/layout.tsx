import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

// Police de la charte CJP
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Retrouvez, téléchargez et vérifiez les certificats des formations du Club des Jeunes Programmeurs (CJP), Université de Labé.";

export const metadata: Metadata = {
  // Adresse publique du site (liens absolus des aperçus de partage), à définir au déploiement.
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: "Certificats CJP", template: "%s · CJP" },
  description: DESCRIPTION,
  icons: { icon: "/logo.png" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Certificats CJP",
    title: "Certificats du CJP",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: "Certificats du CJP", description: DESCRIPTION },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-outfit">{children}</body>
    </html>
  );
}
