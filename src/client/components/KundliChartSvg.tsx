import type { ChartResult, ChartStyle } from '@shared/types';

const PLANET_ABBR: Record<string, string> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

const SIGN_ABBR = ['Ar', 'Ta', 'Ge', 'Ca', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

const NORTH_HOUSE_POS: Record<number, { x: number; y: number; signY: number }> = {
  1: { x: 200, y: 100, signY: 62 },
  2: { x: 105, y: 48, signY: 26 },
  3: { x: 46, y: 105, signY: 78 },
  4: { x: 100, y: 200, signY: 162 },
  5: { x: 46, y: 295, signY: 268 },
  6: { x: 105, y: 355, signY: 382 },
  7: { x: 200, y: 300, signY: 338 },
  8: { x: 295, y: 355, signY: 382 },
  9: { x: 354, y: 295, signY: 268 },
  10: { x: 300, y: 200, signY: 162 },
  11: { x: 354, y: 105, signY: 78 },
  12: { x: 295, y: 48, signY: 26 },
};

const SOUTH_SIGN_CELL: Record<number, { col: number; row: number }> = {
  11: { col: 0, row: 0 },
  0: { col: 1, row: 0 },
  1: { col: 2, row: 0 },
  2: { col: 3, row: 0 },
  3: { col: 3, row: 1 },
  4: { col: 3, row: 2 },
  5: { col: 3, row: 3 },
  6: { col: 2, row: 3 },
  7: { col: 1, row: 3 },
  8: { col: 0, row: 3 },
  9: { col: 0, row: 2 },
  10: { col: 0, row: 1 },
};

export function KundliChartSvg({
  chart,
  style,
  useNavamsa = false,
  title,
  selectedHouse,
  onSelectHouse,
  onSelectPlanet,
}: {
  chart: ChartResult;
  style: ChartStyle;
  useNavamsa?: boolean;
  title?: string;
  selectedHouse?: number | null;
  onSelectHouse?: (house: number) => void;
  onSelectPlanet?: (planet: string) => void;
}) {
  const ascIndex = chart.ascendant?.signIndex ?? 0;

  const formatPlanet = (p: ChartResult['placements'][number]) =>
    `${PLANET_ABBR[p.planet] ?? p.planet.slice(0, 2)}${p.isRetrograde ? '(R)' : ''}`;

  if (style === 'south') {
    const planetsBySign = new Map<number, ChartResult['placements']>();
    for (const p of chart.placements) {
      const idx = useNavamsa ? p.navamsaSignIndex : p.signIndex;
      const list = planetsBySign.get(idx) ?? [];
      list.push(p);
      planetsBySign.set(idx, list);
    }

    return (
      <div className="flex flex-col items-center">
        {title && <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold-300">{title}</div>}
        <svg viewBox="0 0 400 400" className="w-full max-w-[360px] rounded-xl border border-gold-500/30 bg-[#050816]/90">
          {Object.entries(SOUTH_SIGN_CELL).map(([sIdxStr, { col, row }]) => {
            const sIdx = Number(sIdxStr);
            const x = col * 100;
            const y = row * 100;
            const houseNum = ((sIdx - ascIndex + 12) % 12) + 1;
            const isAsc = !useNavamsa && chart.ascendant && sIdx === ascIndex;
            const isSelected = selectedHouse === houseNum;
            const planets = planetsBySign.get(sIdx) ?? [];

            return (
              <g
                key={sIdx}
                className="cursor-pointer"
                onClick={() => {
                  onSelectHouse?.(houseNum);
                  if (planets[0]) onSelectPlanet?.(planets[0].planet);
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={100}
                  height={100}
                  fill={isSelected ? 'rgba(212,175,55,0.22)' : isAsc ? 'rgba(212,175,55,0.12)' : 'transparent'}
                  stroke="rgba(212,175,55,0.45)"
                  strokeWidth="1.2"
                />
                <text x={x + 8} y={y + 18} fill="#94a3b8" fontSize="11" fontWeight="600">
                  {SIGN_ABBR[sIdx]}
                </text>
                {isAsc && (
                  <text x={x + 68} y={y + 18} fill="#f3d06b" fontSize="11" fontWeight="700">
                    Asc
                  </text>
                )}
                <text x={x + 50} y={y + 54} textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="600">
                  {planets.slice(0, 3).map(formatPlanet).join(' ')}
                </text>
                {planets.length > 3 && (
                  <text x={x + 50} y={y + 74} textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="600">
                    {planets.slice(3).map(formatPlanet).join(' ')}
                  </text>
                )}
              </g>
            );
          })}
          <rect x={100} y={100} width={200} height={200} fill="rgba(5,8,22,0.92)" stroke="rgba(212,175,55,0.45)" strokeWidth="1.2" />
          <text x={200} y={192} textAnchor="middle" fill="#f3d06b" fontSize="16" fontWeight="700">
            {useNavamsa ? 'Navamsa (D9)' : 'Rashi (D1)'}
          </text>
          <text x={200} y={216} textAnchor="middle" fill="#94a3b8" fontSize="11.5">
            {chart.ascendant ? `Lagna: ${chart.ascendant.sign}` : 'Moon Chart (Time Unknown)'}
          </text>
        </svg>
      </div>
    );
  }

  const planetsByHouse = new Map<number, ChartResult['placements']>();
  for (const p of chart.placements) {
    const sIdx = useNavamsa ? p.navamsaSignIndex : p.signIndex;
    const h = ((sIdx - ascIndex + 12) % 12) + 1;
    const list = planetsByHouse.get(h) ?? [];
    list.push(p);
    planetsByHouse.set(h, list);
  }

  return (
    <div className="flex flex-col items-center">
      {title && <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold-300">{title}</div>}
      <svg viewBox="0 0 400 400" className="w-full max-w-[360px] rounded-xl border border-gold-500/30 bg-[#050816]/90">
        <rect x="4" y="4" width="392" height="392" fill="none" stroke="rgba(212,175,55,0.55)" strokeWidth="1.5" />
        <line x1="4" y1="4" x2="396" y2="396" stroke="rgba(212,175,55,0.45)" strokeWidth="1.2" />
        <line x1="396" y1="4" x2="4" y2="396" stroke="rgba(212,175,55,0.45)" strokeWidth="1.2" />
        <polygon points="200,4 396,200 200,396 4,200" fill="none" stroke="rgba(212,175,55,0.55)" strokeWidth="1.4" />

        {Array.from({ length: 12 }, (_, i) => i + 1).map((house) => {
          const pos = NORTH_HOUSE_POS[house];
          const signIdx = (ascIndex + house - 1) % 12;
          const planets = planetsByHouse.get(house) ?? [];
          const isSelected = selectedHouse === house;
          return (
            <g
              key={house}
              className="cursor-pointer"
              onClick={() => {
                onSelectHouse?.(house);
                if (planets[0]) onSelectPlanet?.(planets[0].planet);
              }}
            >
              <circle
                cx={pos.x}
                cy={pos.y - 6}
                r={26}
                fill={isSelected ? 'rgba(212,175,55,0.18)' : 'transparent'}
              />
              <text x={pos.x} y={pos.signY} textAnchor="middle" fill="#d4af37" fontSize="11" fontWeight="600">
                {signIdx + 1} ({SIGN_ABBR[signIdx]})
              </text>
              <text x={pos.x} y={pos.y} textAnchor="middle" fill="#f8fafc" fontSize="12.5" fontWeight="600">
                {planets.slice(0, 3).map(formatPlanet).join(' ')}
              </text>
              {planets.length > 3 && (
                <text x={pos.x} y={pos.y + 16} textAnchor="middle" fill="#f8fafc" fontSize="12.5" fontWeight="600">
                  {planets.slice(3).map(formatPlanet).join(' ')}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
