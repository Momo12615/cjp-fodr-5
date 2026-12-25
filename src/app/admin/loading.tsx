/** Affichée dès le clic sur un onglet, le temps que le serveur prépare la page. */
export default function Chargement() {
  return (
    <div role="status" className="flex flex-col gap-6 motion-safe:animate-pulse">
      <span className="sr-only">Chargement…</span>
      <div aria-hidden="true" className="flex items-center justify-between gap-4">
        <div className="h-4 w-2/5 rounded-full bg-black/10" />
        <div className="h-11 w-44 rounded-full bg-black/10" />
      </div>
      <div aria-hidden="true" className="grid gap-4 xl:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex h-40 flex-col gap-3 rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
            <div className="h-5 w-1/3 rounded-full bg-black/10" />
            <div className="h-3 w-2/3 rounded-full bg-black/5" />
            <div className="h-3 w-1/2 rounded-full bg-black/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
