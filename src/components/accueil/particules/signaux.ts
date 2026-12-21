/**
 * Petits signaux entre la barre de recherche et les particules, sans les coupler :
 *  - « frappe » : une touche a été tapée (onde circulaire) ;
 *  - « trouve » : la recherche a donné au moins un certificat (forme de coche).
 */
export type Signal = "frappe" | "trouve";

const NOM = "cjp-particules";

export function signaler(signal: Signal) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<Signal>(NOM, { detail: signal }));
}

export function ecouterSignaux(rappel: (signal: Signal) => void): () => void {
  const gestionnaire = (e: Event) => rappel((e as CustomEvent<Signal>).detail);
  window.addEventListener(NOM, gestionnaire);
  return () => window.removeEventListener(NOM, gestionnaire);
}
