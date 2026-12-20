import Image from "next/image";

/** Logo officiel du Club des Jeunes Programmeurs (PNG transparent, 467 × 534). */
export function Logo({ hauteur = 45, className = "", prioritaire = false }: { hauteur?: number; className?: string; prioritaire?: boolean }) {
  return (
    <Image
      src="/logo.png"
      alt="CJP — Club des Jeunes Programmeurs"
      width={Math.round((hauteur * 467) / 534)}
      height={hauteur}
      priority={prioritaire}
      className={`h-auto w-auto object-contain ${className}`}
      style={{ height: hauteur }}
    />
  );
}
