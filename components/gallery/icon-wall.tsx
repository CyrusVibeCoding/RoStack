const ROWS = 3;

export function IconWall({ icons }: { icons: string[] }) {
  if (icons.length < 10) return null;
  return <div className="icon-wall" aria-hidden="true">
    {Array.from({ length: ROWS }, (_, row) => {
      const start = Math.floor((row * icons.length) / ROWS);
      const list = [...icons.slice(start), ...icons.slice(0, start)];
      // The list is rendered twice so the loop restarts without a visible jump.
      return <div className="icon-row" key={row}>
        {[...list, ...list].map((src, index) => <img key={index} src={src} alt="" width={96} height={96} decoding="async" />)}
      </div>;
    })}
  </div>;
}
