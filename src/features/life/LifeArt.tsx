export function CropArt({
  color,
  stage,
  kind = 'daisy',
}: {
  color: string;
  stage: number;
  kind?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#795b48" d="M4 40h56v16H4z" />
      <path fill="#a27b56" d="M4 40h56v5H4zM8 52h10v3H8zM42 49h13v3H42z" />
      {stage > 0 && (
        <>
          <path fill="#54866a" d="M30 25h4v19h-4zM21 29h9v5h-9zM34 23h9v5h-9z" />
          <path fill="#8bb777" d="M19 25h8v5h-8zM37 19h9v5h-9z" />
        </>
      )}
      {stage > 1 && kind === 'daisy' && (
        <>
          <path fill={color} d="M24 11h16v15H24zM20 15h24v7H20z" />
          <path fill="#fff1b7" d="M28 15h8v7h-8z" />
        </>
      )}
      {stage > 1 && kind === 'tomato' && (
        <>
          <path fill={color} d="M16 24h12v13H16zM34 18h12v13H34zM27 31h11v10H27z" />
          <path fill="#c9655f" d="M17 33h10v4H17zM35 27h10v4H35z" />
          <path fill="#46795a" d="M19 21h5v6h-5zM37 15h5v6h-5zM30 28h5v6h-5z" />
          <path fill="#ffc7a6" d="M17 26h3v4h-3zM35 20h3v4h-3z" />
        </>
      )}
      {stage > 1 && kind === 'pumpkin' && (
        <>
          <path fill={color} d="M16 24h32v17H16zM20 20h24v25H20z" />
          <path fill="#ce8c43" d="M25 22h3v21h-3zM36 22h3v21h-3z" />
          <path fill="#fff0ae" d="M19 25h3v12h-3z" />
          <path fill="#52775a" d="M29 15h6v8h-6zM33 13h6v4h-6z" />
        </>
      )}
      {stage === 0 && <path fill="#d4ac70" d="M14 42h3v3h-3zM30 44h3v3h-3zM46 42h3v3h-3z" />}
    </svg>
  );
}
export function FishArt({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 64 40" aria-hidden="true" shapeRendering="crispEdges">
      <path
        fill={color}
        d="M12 12h30v20H12zM8 17h4v11H8zM20 8h14v4H20zM42 18h7v-6h8v20h-8v-6h-7z"
      />
      <path fill="#fff4d9" d="M12 24h27v4H12z" />
      <path fill="#375065" d="M17 16h4v4h-4z" />
      <path fill="#ffffff" opacity=".5" d="M26 14h9v3h-9z" />
    </svg>
  );
}

export function AnglerArt() {
  return (
    <svg viewBox="0 0 48 52" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#725b48" d="M8 44h26v4H8z" />
      <path fill="#f4d3aa" d="M12 12h20v18H12zM9 16h26v11H9zM12 8h5v7h-5zM27 8h5v7h-5z" />
      <path fill="#b5c995" d="M11 31h22v13H11zM8 33h6v8H8zM31 33h6v6h-6z" />
      <path fill="#516a59" d="M14 44h6v5h-6zM25 44h6v5h-6z" />
      <path fill="#5b5147" d="M16 21h3v3h-3zM27 21h3v3h-3zM22 26h3v2h-3z" />
      <path fill="#e7bd78" d="M9 12h27v5H9zM15 5h15v8H15z" />
      <path fill="#b28956" d="M15 10h15v3H15z" />
      <path fill="#795d48" d="M35 17h3v23h-3zM38 10h3v9h-3z" />
    </svg>
  );
}
