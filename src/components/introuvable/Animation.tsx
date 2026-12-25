"use client";

import dynamic from "next/dynamic";

/**
 * Next envoie la page 404 racine avec toutes les pages du site : le moteur est donc dans un fichier
 * à part, téléchargé seulement quand la 404 s'affiche.
 */
export const Animation = dynamic(() => import("./PluieDeCode"), { ssr: false });
