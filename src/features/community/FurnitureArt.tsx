import type { FurnitureArtId } from '../../data/catalogs/community';

/**
 * 内景家具图形。按目录里的 art 标识取图，同一种家具在不同房间保持一致的画法，
 * 不同家具各有形状，避免此前 12 间房共用同一组位图。
 */
export function FurnitureArt({ art }: { art: FurnitureArtId }) {
  return (
    <svg viewBox="0 0 64 40" width="64" height="40" shapeRendering="crispEdges" aria-hidden="true">
      {art === 'shelf' && (
        <>
          <path d="M4 2h56v36H4z" fill="#82694e" />
          <path d="M8 6h48v10H8zm0 14h48v10H8z" fill="#b69a70" />
          <path d="M12 7h4v8h-4zm6 0h5v8h-5zm8 0h4v8h-4zm7 0h6v8h-6z" fill="#799681" />
          <path d="M14 21h5v8h-5zm8 0h4v8h-4zm7 0h5v8h-5z" fill="#a46f5e" />
          <path d="M8 16h48v2H8zm0 14h48v2H8z" fill="#685940" />
        </>
      )}
      {art === 'table' && (
        <>
          <path d="M8 14h48v7H8z" fill="#b38760" />
          <path d="M10 12h44v3H10z" fill="#d2ab7e" />
          <path d="M14 21h5v16h-5zm31 0h5v16h-5z" fill="#9a7851" />
          <path d="M26 6h10v7H26z" fill="#dfc895" />
          <path d="M36 7h4v5h-4z" fill="#ac9f72" />
        </>
      )}
      {art === 'plant' && (
        <>
          <path d="M24 26h16v12H24z" fill="#a86f58" />
          <path d="M22 24h20v4H22z" fill="#c68a6f" />
          <path d="M30 8h4v16h-4zM18 12h14v7H18zm16-6h12v12H34z" fill="#6f9a62" />
          <path d="M20 8h10v6H20z" fill="#93b878" />
          <path d="M24 34h16v2H24z" fill="#8a5c49" />
        </>
      )}
      {art === 'counter' && (
        <>
          <path d="M4 18h56v20H4z" fill="#8b6f52" />
          <path d="M2 14h60v6H2z" fill="#cfa87a" />
          <path d="M8 10h5v4H8zm9-2h5v6h-5zm9 1h5v5h-5zm9-1h5v6h-5z" fill="#7f9a83" />
          <path d="M40 8h4v6h-4z" fill="#b8765f" />
          <path d="M8 24h48v4H8z" fill="#a08160" />
        </>
      )}
      {art === 'lamp' && (
        <>
          <path d="M20 4h24v3H20z" fill="#5d6650" />
          <path d="M24 7h16v9H24z" fill="#f2d489" />
          <path d="M30 16h4v16h-4z" fill="#7d7259" />
          <path d="M22 32h20v4H22z" fill="#8f8268" />
          <path d="M26 10h5v4h-5zm7 0h4v4h-4z" fill="#fff0bb" />
        </>
      )}
      {art === 'telescope' && (
        <>
          <path d="M18 12l26-6 3 7-26 6z" fill="#5b6b74" />
          <path d="M44 6l8-2 3 8-8 2z" fill="#7d8f98" />
          <path d="M30 18l-6 16h4l6-14z" fill="#6b5a48" />
          <path d="M34 18l8 14h-4l-7-13z" fill="#6b5a48" />
          <path d="M22 34h20v3H22z" fill="#584a3c" />
        </>
      )}
      {art === 'net' && (
        <>
          <path d="M8 4h48v2H8z" fill="#7d7259" />
          <path d="M14 6v30M26 6v30M38 6v30M50 6v30" stroke="#a99a76" strokeWidth="2" fill="none" />
          <path d="M14 14h36M14 24h36" stroke="#a99a76" strokeWidth="2" fill="none" />
          <path d="M18 30h6v5h-6zm14 0h6v5h-6z" fill="#c98f70" />
        </>
      )}
      {art === 'fire' && (
        <>
          <path d="M8 8h48v30H8z" fill="#7a6a58" />
          <path d="M14 8h36v26H14z" fill="#4c443c" />
          <path d="M26 33l6-12 6 12z" fill="#d97f4a" />
          <path d="M28 33l4-8 4 8z" fill="#f0c169" />
          <path d="M10 36h44v4H10z" fill="#8c7a63" />
          <path d="M18 12h6v3h-6zm22 0h6v3h-6z" fill="#a1917a" />
        </>
      )}
      {art === 'bed' && (
        <>
          <path d="M6 22h52v10H6z" fill="#9b7f60" />
          <path d="M8 14h48v9H8z" fill="#c9a97f" />
          <path d="M10 16h16v7H10z" fill="#e6d3ad" />
          <path d="M8 32h5v6H8zm43 0h5v6h-5z" fill="#7d6549" />
          <path d="M30 18h24v5H30z" fill="#b0876a" />
        </>
      )}
      {art === 'frame' && (
        <>
          <path d="M10 4h44v30H10z" fill="#8a6f52" />
          <path d="M14 8h36v22H14z" fill="#e3d4b4" />
          <path d="M18 24h28v3H18z" fill="#a9bfa0" />
          <path d="M32 12h4v8h-4z" fill="#d7b46e" />
          <path d="M24 18h6v3h-6zm12 0h6v3h-6z" fill="#c8a06a" />
          <path d="M28 38h8v2h-8z" fill="#6f5942" />
        </>
      )}
      {art === 'rug' && (
        <>
          <ellipse cx="32" cy="26" rx="28" ry="11" fill="#c0a06f" />
          <ellipse cx="32" cy="26" rx="20" ry="7" fill="#dcf0d4" />
          <ellipse cx="32" cy="26" rx="10" ry="4" fill="#9fc2a0" />
        </>
      )}
      {art === 'bench' && (
        <>
          <path d="M6 6h52v4H6z" fill="#a8865e" />
          <path d="M6 12h52v3H6z" fill="#c2a276" />
          <path d="M8 15h48v7H8z" fill="#c9a97a" />
          <path d="M12 22h5v14h-5zm35 0h5v14h-5z" fill="#8d6f4c" />
        </>
      )}
    </svg>
  );
}
