import { NextResponse, type NextRequest } from "next/server";

import { NOM_COOKIE_SESSION } from "./lib/auth/constantes";

/**
 * Redirection rapide vers la page de connexion quand il n'y a pas de cookie de
 * session. Ce n'est PAS la protection : chaque page et chaque action
 * d'administration vérifie la session en base (src/lib/auth/dal.ts).
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(NOM_COOKIE_SESSION)) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("suite", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
