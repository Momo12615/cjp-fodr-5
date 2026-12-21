/** Dimensions d'une image JPEG, PNG ou WebP, lues dans son en-tête (null si inconnu). */
export function dimensions(octets: Buffer): { largeur: number; hauteur: number } | null {
  // PNG : IHDR
  if (octets.length > 24 && octets.readUInt32BE(0) === 0x89504e47) {
    return { largeur: octets.readUInt32BE(16), hauteur: octets.readUInt32BE(20) };
  }
  // JPEG : premier marqueur SOFn
  if (octets.length > 4 && octets[0] === 0xff && octets[1] === 0xd8) {
    let i = 2;
    while (i + 9 < octets.length) {
      if (octets[i] !== 0xff) {
        i++;
        continue;
      }
      const marqueur = octets[i + 1];
      const longueur = octets.readUInt16BE(i + 2);
      if (marqueur >= 0xc0 && marqueur <= 0xcf && marqueur !== 0xc4 && marqueur !== 0xc8 && marqueur !== 0xcc) {
        return { hauteur: octets.readUInt16BE(i + 5), largeur: octets.readUInt16BE(i + 7) };
      }
      i += 2 + longueur;
    }
    return null;
  }
  // WebP : VP8 / VP8L / VP8X
  if (octets.length > 30 && octets.toString("ascii", 0, 4) === "RIFF" && octets.toString("ascii", 8, 12) === "WEBP") {
    const bloc = octets.toString("ascii", 12, 16);
    if (bloc === "VP8 ") return { largeur: octets.readUInt16LE(26) & 0x3fff, hauteur: octets.readUInt16LE(28) & 0x3fff };
    if (bloc === "VP8L") {
      const b = octets.readUInt32LE(21);
      return { largeur: (b & 0x3fff) + 1, hauteur: ((b >> 14) & 0x3fff) + 1 };
    }
    if (bloc === "VP8X") return { largeur: octets.readUIntLE(24, 3) + 1, hauteur: octets.readUIntLE(27, 3) + 1 };
  }
  return null;
}
