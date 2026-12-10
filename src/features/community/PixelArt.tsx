import type { CommunityPlace } from '../../data/catalogs/community';
import type { MapPoint, CommunityRegion } from '../../shared/types/community';

function WildLandscape({ region, route }: { region: CommunityRegion; route: MapPoint[] }) {
  const forest = region === 'forest';
  return (
    <svg
      className="town-landscape"
      viewBox="0 0 960 680"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <pattern id="wild-ground" width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill={forest ? '#749c70' : '#d5c29a'} />
          <path d="M4 8h4v4H4zm20 16h6v3h-6z" fill={forest ? '#91b484' : '#e8d8b3'} />
        </pattern>
        <pattern id="wild-water" width="40" height="24" patternUnits="userSpaceOnUse">
          <rect width="40" height="24" fill={forest ? '#598f91' : '#679da9'} />
          <path d="M4 6h20v3H4zm24 12h12v2H24z" fill="#9ec6c3" />
        </pattern>
      </defs>
      <rect width="960" height="680" fill="url(#wild-ground)" />
      <path
        d="M40 260H920M40 540H920M300 40V640M780 40V640"
        stroke={forest ? '#b7ac80' : '#bca47c'}
        strokeWidth="32"
      />
      {forest ? (
        <>
          <rect x="480" y="0" width="40" height="400" fill="url(#wild-water)" />
          <rect x="468" y="240" width="64" height="40" fill="#ad8d5d" />
          {[244, 256, 268].map((y) => (
            <path key={y} d={`M468 ${y}h64`} stroke="#725f48" strokeWidth="3" />
          ))}
          <path d="M484 400h32v24h-32z" fill="#a6c7bc" />
          {[40, 260, 360, 600, 700, 920].flatMap((x, i) =>
            [40, 190, 400, 630].map((y) => (
              <PixelTree key={`${x}-${y}`} x={x} y={y} blossom={i === 3} />
            )),
          )}
          {[120, 260, 620, 830].map((x) => (
            <g key={x} transform={`translate(${x} 350)`}>
              <path d="M0 0h16v4h4v8H-4V4H0z" fill="#c58770" />
              <rect x="4" y="12" width="8" height="12" fill="#eddcc0" />
              <path d="M0 4h4v4H0zm10 0h4v4h-4z" fill="#f4e4bd" />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="400" y="360" width="560" height="320" fill="url(#wild-water)" />
          <rect x="400" y="520" width="560" height="40" fill="#b69769" />
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${400 + i * 40} 520v40`} stroke="#7d775d" strokeWidth="3" />
          ))}
          <path d="M860 420h64v16h-8v12h-48v-12h-8z" fill="#7d6455" />
          <path d="M888 380h4v40h-4zM896 382l24 30h-24z" fill="#f3e5be" />
          <path d="M460 580h64v16h-8v12h-48v-12h-8z" fill="#836d59" />
          <path d="M488 564h4v20h-4z" fill="#e9d6ac" />
          {[70, 330, 900].map((x) => (
            <PixelTree key={x} x={x} y={50} />
          ))}
          {[100, 210, 360].map((x) => (
            <g key={x} transform={`translate(${x} 610)`}>
              <path d="M0 0h12v4h4v8H-4V4H0z" fill="#edd9bb" />
              <path d="M2 2h2v8H2zm6 0h2v8H8z" fill="#c9a889" />
            </g>
          ))}
        </>
      )}
      <g transform="translate(310 310)">
        <PixelPet character={forest ? 'fox' : 'penguin'} />
      </g>
      {route.map((p, i) => (
        <rect key={i} x={p.x * 40 + 17} y={p.y * 40 + 17} width="6" height="6" fill="#fff0b0" />
      ))}
      <path d="M0 0h960v8H8v664h944V8h8v672H0z" fill={forest ? '#46694d' : '#7e9589'} />
    </svg>
  );
}

/** 地图专用原创像素形象；桌面上的原始立绘与装扮保持不变。 */
export function PixelPet({ character, walking = false }: { character: string; walking?: boolean }) {
  const white = ['shiro', 'rabbit', 'penguin'].includes(character);
  const human = character.includes('shin') || character === 'math_master';
  const coat = white
    ? '#f4ecd4'
    : character === 'fox'
      ? '#d78446'
      : character === 'bear'
        ? '#a47a58'
        : '#e6ab5a';
  const shirt = human ? '#d85957' : '#769c83';
  return (
    <svg
      className={`pixel-pet ${walking ? 'pixel-walking' : ''}`}
      width="24"
      height="28"
      viewBox="0 0 24 28"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M4 25h16v2H4z" fill="#29463d" opacity=".25" />
      <g className="pixel-pet-body">
        <path d={human ? 'M5 3h14v3h2v8H3V6h2z' : 'M4 2h4v3h8V2h4v15H4z'} fill="#493f3c" />
        <path
          d={human ? 'M5 7h14v10H5z' : 'M5 4h2v3h10V4h2v12H5z'}
          fill={human ? '#efc799' : coat}
        />
        {!human && <path d="M6 4h1v3H6zm11 0h1v3h-1z" fill="#d89483" />}
        <path d="M7 10h2v3H7zm8 0h2v3h-2z" fill="#403d3a" />
        <path d="M10 14h4v1h-4z" fill="#a26854" />
        <path d="M6 17h12v7H6zM4 18h2v4H4zm14 0h2v4h-2z" fill={shirt} />
        <path d="M10 18h4v5h-4z" fill="#e9ddac" />
        <path className="pixel-foot-left" d="M6 24h5v2H6z" fill="#554c46" />
        <path className="pixel-foot-right" d="M13 24h5v2h-5z" fill="#554c46" />
        {human && <path d="M5 4h14v4H5zM4 8h3v2H4z" fill="#3c3d42" />}
      </g>
    </svg>
  );
}

function PixelTree({ x, y, blossom = false }: { x: number; y: number; blossom?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-20 24h44v8h-44z" fill="#486c46" opacity=".22" />
      <path d="M-4 0h12v28H-4z" fill="#79624a" />
      <path d="M-2 3h4v22h-4z" fill="#ac845b" />
      <path
        d="M-20-24h8v-12h28v8h12v12h8V8H24v8h-40V8h-12v-24h8z"
        fill={blossom ? '#aa6987' : '#3f7351'}
      />
      <path
        d="M-16-22h8v-8h24v8h8v16h-8V4H-8v-6h-16v-12h8z"
        fill={blossom ? '#e4a1af' : '#6da35c'}
      />
      <path d="M-8-24H8v8H-8zm-8 14h8v8h-8z" fill={blossom ? '#f6c6c1' : '#91bb6b'} />
    </g>
  );
}

export function PixelLandscape({
  route,
  region = 'town',
}: {
  route: MapPoint[];
  region?: CommunityRegion;
}) {
  if (region !== 'town') return <WildLandscape route={route} region={region} />;
  return (
    <svg
      className="town-landscape"
      viewBox="0 0 960 680"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <pattern id="pixel-grass" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#8fb879" />
          <path d="M4 8h4v4H4zm20 20h4v4h-4zm8-24h4v4h-4z" fill="#85ad6f" />
          <path d="M8 24h4v-4h4v8H8z" fill="#a3c68a" />
        </pattern>
        <pattern id="pixel-road" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#cfb68a" />
          <path d="M0 0h40v2H0zM0 20h40v2H0zM20 0h2v20h-2zM6 20h2v20H6z" fill="#baa17d" />
          <path d="M2 3h16v2H2zm22 20h14v2H24z" fill="#dfc79a" />
        </pattern>
        <pattern id="pixel-water" width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="40" height="20" fill="#59989c" />
          <path d="M4 8h16v3H4zm24 7h8v2h-8z" fill="#8bbfba" />
        </pattern>
      </defs>
      <rect width="960" height="680" fill="url(#pixel-grass)" />
      <path
        d="M40 260H920M40 580H920M300 40V640M620 40V640M40 340H920"
        stroke="#69875c"
        strokeWidth="48"
      />
      <path
        d="M40 260H920M40 580H920M300 40V640M620 40V640M40 340H920"
        stroke="url(#pixel-road)"
        strokeWidth="40"
      />
      {Array.from({ length: 22 }, (_, i) => (
        <g key={i} transform={`translate(${40 + i * 40} 16)`}>
          <rect width="6" height="18" fill="#eddbb2" />
          <rect x="6" y="6" width="34" height="5" fill="#c7b58c" />
        </g>
      ))}
      <rect x="384" y="272" width="192" height="56" fill="#60766c" />
      <rect x="392" y="272" width="176" height="48" fill="#b2bba5" />
      <rect x="400" y="280" width="160" height="40" fill="url(#pixel-water)" />
      <path d="M468 278h24v30h-24zM476 266h8v24h-8z" fill="#d9d9ba" />
      <path d="M456 291h16v4h-16zm32 0h16v4h-16z" fill="#d2e4cd" />
      {[80, 240, 400, 560, 720, 880].flatMap((x, i) =>
        [70, 450, 642].map((y) => (
          <PixelTree key={`${x}-${y}`} x={x} y={y} blossom={i % 3 === 0} />
        )),
      )}
      {[90, 230, 410, 560, 740, 880].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 390 : 195})`}>
          <path d="M0 12h32v8H0zM4 20h4v8H4zm20 0h4v8h-4z" fill="#746349" />
          <path d="M0 0h32v10H0zM0 13h32v4H0z" fill="#ba9566" />
        </g>
      ))}
      {[80, 360, 680, 870].flatMap((x) =>
        [230, 550].map((y) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <path d="M0-35h4V4H0zM-4 4H8v4H-4zM-6-42h16v14H-6z" fill="#4e6154" />
            <path d="M-2-39h8v8h-8z" fill="#ffe4a2" />
          </g>
        )),
      )}
      {Array.from({ length: 36 }, (_, i) => {
        const x = 46 + ((i * 67) % 870),
          y = i % 2 ? 610 : 380;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M2 4h2v8H2z" fill="#517b4c" />
            <path d="M0 0h6v4H0zM2-2h2v8H2z" fill={i % 3 ? '#ecd494' : '#edb6af'} />
          </g>
        );
      })}
      <g transform="translate(770 350)">
        <path d="M0 0h48v24H0zM8 24h4v16H8zm28 0h4v16h-4z" fill="#776348" />
        <path d="M4 4h40v16H4z" fill="#edd6a1" />
        <text x="24" y="15" fontSize="9" textAnchor="middle" fill="#6a634b">
          小镇广场
        </text>
      </g>
      <g transform="translate(164 312)">
        <PixelPet character="rabbit" />
        <text x="12" y="-5" textAnchor="middle" fontSize="9" fill="#3d5d42">
          小兔
        </text>
      </g>
      <g transform="translate(676 590)">
        <PixelPet character="shiro" />
        <text x="12" y="-5" textAnchor="middle" fontSize="9" fill="#3d5d42">
          小白
        </text>
      </g>
      {route.map((p, i) => (
        <rect
          key={i}
          x={(p.x + 0.5) * 40 - 3}
          y={(p.y + 0.5) * 40 - 3}
          width="6"
          height="6"
          fill="#fff3ba"
        />
      ))}
      <path d="M0 0h960v8H8v664h944V8h8v672H0z" fill="#46694d" />
    </svg>
  );
}

export function PixelBuilding({ place }: { place: CommunityPlace }) {
  if (place.id === 'lighthouse')
    return (
      <svg
        className="pixel-building-art"
        viewBox="0 0 160 132"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path d="M28 118h104v10H28z" fill="#8b9a8a" />
        <path d="M60 34h44l12 84H48z" fill="#e9e3c9" />
        <path d="M56 60h52v16H56zM52 92h60v14H52z" fill="#b96e5a" />
        <path d="M56 14h52v24H56z" fill="#536d72" />
        <path d="M60 18h16v16H60zm20 0h24v16H80z" fill="#f1d685" />
        <path d="M52 10h60v6H52zM64 4h36v6H64z" fill="#58747b" />
        <path d="M68 98h20v20H68z" fill="#586567" />
        <path d="M72 43h12v12H72zm0 36h12v10H72z" fill="#779ba3" />
        <path d="M42 118h80v6H42z" fill="#c3b58e" />
      </svg>
    );
  if (place.id === 'firefly')
    return (
      <svg
        className="pixel-building-art"
        viewBox="0 0 160 132"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path d="M8 114h144v10H8z" fill="#567450" />
        <path d="M32 24h12V12h4v12h12l60 88H0z" fill="#d3b578" />
        <path d="M44 32l60 80H10z" fill="#b48d59" />
        <path d="M44 42l30 70H22z" fill="#4e5e4b" />
        <path d="M110 74h28v6h-28zM120 64h8v10h-8zM114 80h20v26h-20z" fill="#5d6750" />
        <path d="M118 84h12v16h-12z" fill="#f8d97d" />
        <path d="M94 114h48v4H94z" fill="#8f7454" />
        {[20, 70, 130].map((x) => (
          <rect key={x} x={x} y={(x % 40) + 25} width="4" height="4" fill="#e9efac" />
        ))}
      </svg>
    );
  if (place.id === 'mushroom')
    return (
      <svg
        className="pixel-building-art"
        viewBox="0 0 160 132"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path d="M24 116h112v8H24z" fill="#53754e" />
        <path d="M32 48h96v68H32z" fill="#ead8b0" />
        <path d="M40 8h80v8h16v16h12v24H12V32h12V16h16z" fill="#a76158" />
        <path d="M40 12h76v8h16v12h8v16H20V32h12V20h8z" fill="#d78d77" />
        <path d="M40 24h16v12H40zm48-8h20v12H88zm24 20h12v8h-12z" fill="#f4dbb4" />
        <path d="M54 78h28v38H54z" fill="#806b4d" />
        <path d="M92 70h24v24H92z" fill="#719b8c" />
        <path d="M102 70h4v24h-4zM92 80h24v4H92z" fill="#e6c99b" />
      </svg>
    );
  const roof =
    place.region !== 'town'
      ? place.color
      : ['#5c8d81', '#b56e50', '#737b9b', '#839867', '#ac7e61', '#607c9a'][
          ['home', 'cafe', 'library', 'garden', 'neighbor', 'observatory'].indexOf(place.id)
        ];
  const special = place.id === 'observatory';
  return (
    <svg
      viewBox="0 0 160 132"
      shapeRendering="crispEdges"
      className="pixel-building-art"
      aria-hidden="true"
    >
      <path d="M12 116h148v12H12z" fill="#436447" opacity=".3" />
      <path d="M12 44h136v72H12z" fill="#75684e" />
      <path d="M16 46h128v66H16z" fill="#e8d4a7" />
      <path d="M16 102h128v10H16z" fill="#bfac86" />
      {[56, 72, 88].map((y) => (
        <path key={y} d={`M16 ${y}h128v2H16z`} fill="#d3bf97" />
      ))}
      <path
        d={
          special
            ? 'M52 0h56v8h16v8h12v16h12v16H12V32h12V16h12V8h16z'
            : 'M28 4h104v8h8v12h8v12h8v16H4V36h8V24h8V12h8z'
        }
        fill="#4a5a50"
      />
      <path
        d={
          special
            ? 'M52 4h56v8h16v8h8v16h12v8H16v-8h12V20h8v-8h16z'
            : 'M32 8h96v8h8v12h8v12h8v8H8v-8h8V28h8V16h8z'
        }
        fill={roof}
      />
      {[20, 32, 44].map((y, i) => (
        <g key={y}>
          <path
            d={`M${24 - i * 8} ${y}h${112 + i * 16}v3H${24 - i * 8}z`}
            fill="#f9e4bd"
            opacity=".23"
          />
          {[40, 64, 88, 112].map((x) => (
            <rect
              key={x}
              x={x + (i % 2) * 8}
              y={y - 8}
              width="3"
              height="8"
              fill="#344f4c"
              opacity=".22"
            />
          ))}
        </g>
      ))}
      {!special && (
        <>
          <path d="M110 0h16v24h-16z" fill="#826b56" />
          <path d="M108 0h20v6h-20z" fill="#b59a7b" />
        </>
      )}
      {[26, 112].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="65" width="28" height="31" fill="#a0815e" />
          <rect x={x} y="68" width="22" height="22" fill="#75a5a3" />
          <path d={`M${x + 2} 70h8v8h-8z`} fill="#bad1bc" />
          <path d={`M${x + 10} 68h3v22h-3zM${x} 78h22v3h-22z`} fill="#e8d7a9" />
          <rect x={x - 5} y="94" width="32" height="6" fill="#84654e" />
          <path d={`M${x - 2} 91h26v4h-26z`} fill="#6e995f" />
        </g>
      ))}
      <path d="M48 70h28v42H48z" fill="#695b48" />
      <path d="M52 74h20v38H52z" fill="#9d805b" />
      <path d="M55 77h14v13H55z" fill="#6f9391" />
      <path d="M67 96h3v3h-3z" fill="#eac97a" />
      <path d="M44 112h36v6H44zM40 118h44v6H40z" fill="#e0c99a" />
      {place.id === 'cafe' && (
        <>
          <path d="M16 52h128v12H16z" fill="#f2e5c5" />
          {[16, 40, 64, 88, 112].map((x) => (
            <rect key={x} x={x} y="52" width="12" height="12" fill="#c07b62" />
          ))}
        </>
      )}
      {place.id === 'garden' && <path d="M32 12h96v30H32z" fill="#b7d1b4" opacity=".5" />}
      {special && <path d="M74 2h12v28H74zM64 12h32v8H64z" fill="#e3d6a2" />}
      <rect x="77" y="77" width="28" height="20" fill="#f1dfb6" />
      <text x="91" y="91" textAnchor="middle" fontSize="12" fill="#80654f">
        {place.icon}
      </text>
    </svg>
  );
}
