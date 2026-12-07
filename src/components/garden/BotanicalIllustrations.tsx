import React from 'react';
import type { GardenDecorationSpec, GardenPlantSpec } from '../../services/garden/gardenEngine';

/**
 * Custom botanical SVG artwork for every unlockable plant across all 5 growth stages
 * (1: Seed, 2: Sprout, 3: Sapling, 4: Blooming, 5: Canopy).
 */
export function PlantIllustration({
  kind,
  stageIndex,
  accentColor,
  unlocked,
  size = 96,
}: {
  kind: GardenPlantSpec['kind'];
  stageIndex: 1 | 2 | 3 | 4 | 5;
  accentColor: string;
  unlocked: boolean;
  size?: number;
}) {
  const leafColor = unlocked ? accentColor : '#C7C2B4';
  const darkLeaf = unlocked ? '#34483C' : '#A9A496';
  const potColor = unlocked ? '#E9BFA7' : '#DCD6C8';
  const potRim = unlocked ? '#D7A58A' : '#CFC8B8';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      {/* Terracotta Pot */}
      <path d="M36 86H84L77 109H43L36 86Z" fill={potColor} />
      <rect x="32" y="80" width="56" height="8" rx="3" fill={potRim} />
      <ellipse cx="60" cy="80" rx="22" ry="3.5" fill={unlocked ? '#5C4A3D' : '#B7B0A1'} />

      {/* Stage 1: Seed / Resting Mound */}
      {stageIndex === 1 && (
        <g>
          <ellipse cx="60" cy="77" rx="7" ry="4.5" fill={darkLeaf} opacity="0.85" />
          <path d="M60 73C60 69 63 66 66 65" stroke={leafColor} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Stage 2: Sprout */}
      {stageIndex === 2 && (
        <g>
          <path d="M60 79V58" stroke={darkLeaf} strokeWidth="3" strokeLinecap="round" />
          <path d="M60 64C48 64 43 56 45 48C53 48 60 54 60 64Z" fill={leafColor} />
          <path d="M60 61C71 61 76 53 74 45C66 45 60 51 60 61Z" fill={darkLeaf} />
        </g>
      )}

      {/* Stage 3+: Sapling, Blooming, Canopy — tailored per botanical species */}
      {stageIndex >= 3 && kind === 'herb' && (
        <g>
          <path d="M60 79V38" stroke={darkLeaf} strokeWidth="3" strokeLinecap="round" />
          <path d="M60 68C44 66 36 56 40 46C51 47 59 55 60 68Z" fill={leafColor} />
          <path d="M60 63C76 61 84 51 80 41C69 42 61 50 60 63Z" fill={leafColor} />
          <path d="M60 52C46 49 41 39 46 30C55 32 60 40 60 52Z" fill={darkLeaf} />
          <path d="M60 47C73 44 78 34 73 26C64 28 60 36 60 47Z" fill={leafColor} />
          {stageIndex >= 4 && (
            <>
              <circle cx="54" cy="24" r="4" fill="#E9BFA7" />
              <circle cx="65" cy="20" r="4.5" fill="#D68E6C" />
            </>
          )}
          {stageIndex === 5 && (
            <>
              <path d="M44 74C32 70 28 60 32 52C41 55 46 63 44 74Z" fill={darkLeaf} opacity="0.85" />
              <path d="M76 74C88 70 92 60 88 52C79 55 74 63 76 74Z" fill={darkLeaf} opacity="0.85" />
            </>
          )}
        </g>
      )}

      {stageIndex >= 3 && kind === 'fern' && (
        <g>
          <path d="M60 79C56 58 46 42 30 34" stroke={darkLeaf} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M60 79C64 58 74 42 90 34" stroke={darkLeaf} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M60 79C60 56 60 38 60 22" stroke={leafColor} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="44" cy="48" rx="9" ry="4" transform="rotate(-30 44 48)" fill={leafColor} />
          <ellipse cx="76" cy="48" rx="9" ry="4" transform="rotate(30 76 48)" fill={leafColor} />
          <ellipse cx="52" cy="36" rx="8" ry="3.5" transform="rotate(-18 52 36)" fill={darkLeaf} />
          <ellipse cx="68" cy="36" rx="8" ry="3.5" transform="rotate(18 68 36)" fill={darkLeaf} />
          {stageIndex >= 4 && (
            <>
              <ellipse cx="38" cy="60" rx="8" ry="3.5" transform="rotate(-22 38 60)" fill={darkLeaf} />
              <ellipse cx="82" cy="60" rx="8" ry="3.5" transform="rotate(22 82 60)" fill={darkLeaf} />
            </>
          )}
          {stageIndex === 5 && (
            <circle cx="60" cy="18" r="5" fill="#A8BFA0" />
          )}
        </g>
      )}

      {stageIndex >= 3 && kind === 'lavender' && (
        <g>
          <path d="M52 79L44 32" stroke="#5A7257" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M60 79V24" stroke="#5A7257" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M68 79L76 32" stroke="#5A7257" strokeWidth="2.2" strokeLinecap="round" />
          {[24, 32, 40].map((y) => (
            <ellipse key={y} cx="60" cy={y} rx="5" ry="3.5" fill={leafColor} />
          ))}
          {[32, 40, 48].map((y) => (
            <g key={`side-${y}`}>
              <ellipse cx="45" cy={y} rx="4" ry="3" fill={leafColor} opacity="0.9" />
              <ellipse cx="75" cy={y} rx="4" ry="3" fill={leafColor} opacity="0.9" />
            </g>
          ))}
          {stageIndex >= 4 && (
            <>
              <circle cx="60" cy="18" r="4" fill="#A392C2" />
              <circle cx="43" cy="26" r="3.5" fill="#A392C2" />
              <circle cx="77" cy="26" r="3.5" fill="#A392C2" />
            </>
          )}
          {stageIndex === 5 && (
            <>
              <path d="M60 79C48 72 38 70 30 72" stroke="#6C8A63" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M60 79C72 72 82 70 90 72" stroke="#6C8A63" strokeWidth="2.5" strokeLinecap="round" />
            </>
          )}
        </g>
      )}

      {stageIndex >= 3 && (kind === 'olive' || kind === 'bonsai') && (
        <g>
          <path
            d={kind === 'bonsai' ? 'M60 80C54 66 68 56 58 40' : 'M60 80V44'}
            stroke="#6B5645"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="60" cy="36" r="18" fill={leafColor} />
          <circle cx="44" cy="44" r="13" fill={darkLeaf} />
          <circle cx="76" cy="44" r="13" fill={darkLeaf} />
          {stageIndex >= 4 && (
            <>
              <circle cx="52" cy="26" r="12" fill="#A8BFA0" />
              <circle cx="70" cy="28" r="11" fill={leafColor} />
            </>
          )}
          {stageIndex === 5 && (
            <>
              <circle cx="60" cy="20" r="11" fill={darkLeaf} />
              <circle cx="48" cy="40" r="2.8" fill="#E9BFA7" />
              <circle cx="71" cy="37" r="2.8" fill="#E9BFA7" />
            </>
          )}
        </g>
      )}

      {stageIndex >= 3 && kind === 'camellia' && (
        <g>
          <path d="M60 79V40" stroke={darkLeaf} strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="46" cy="58" rx="11" ry="6" transform="rotate(-25 46 58)" fill={darkLeaf} />
          <ellipse cx="74" cy="58" rx="11" ry="6" transform="rotate(25 74 58)" fill={darkLeaf} />
          <circle cx="60" cy="36" r="11" fill={leafColor} />
          <circle cx="60" cy="36" r="6" fill="#F9ECE4" />
          <circle cx="60" cy="36" r="2.8" fill="#B57352" />
          {stageIndex >= 4 && (
            <>
              <circle cx="43" cy="44" r="8" fill="#E9BFA7" />
              <circle cx="77" cy="44" r="8" fill="#E9BFA7" />
            </>
          )}
          {stageIndex === 5 && (
            <circle cx="60" cy="20" r="7" fill={leafColor} />
          )}
        </g>
      )}
    </svg>
  );
}

export function DecorationIcon({ kind, unlocked }: { kind: GardenDecorationSpec['kind']; unlocked: boolean }) {
  const stroke = unlocked ? '#34483C' : '#9B9688';
  const fill = unlocked ? '#E9BFA7' : '#E2DDD0';
  const sage = unlocked ? '#A8BFA0' : '#D5D0C3';

  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {kind === 'stepping_stones' && (
        <>
          <ellipse cx="16" cy="34" rx="8" ry="4.5" fill={sage} stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="32" cy="24" rx="7" ry="4" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="20" cy="14" rx="6" ry="3.5" fill={sage} stroke={stroke} strokeWidth="1.5" />
        </>
      )}
      {kind === 'lantern' && (
        <>
          <path d="M14 18L24 10L34 18H14Z" fill={sage} stroke={stroke} strokeWidth="1.5" />
          <rect x="18" y="18" width="12" height="12" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="21" y="30" width="6" height="8" fill={sage} stroke={stroke} strokeWidth="1.5" />
          <line x1="15" y1="38" x2="33" y2="38" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {kind === 'bench' && (
        <>
          <rect x="8" y="16" width="32" height="6" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="6" y="25" width="36" height="5" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <line x1="12" y1="30" x2="12" y2="38" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="30" x2="36" y2="38" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {kind === 'birdbath' && (
        <>
          <path d="M12 18H36C34 24 29 26 24 26C19 26 14 24 12 18Z" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="21" y="26" width="6" height="11" fill={sage} stroke={stroke} strokeWidth="1.5" />
          <rect x="15" y="37" width="18" height="3" rx="1.5" fill={stroke} />
        </>
      )}
      {kind === 'trellis' && (
        <>
          <path d="M12 38V22C12 15 17 10 24 10C31 10 36 15 36 22V38" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <circle cx="15" cy="18" r="3" fill={sage} />
          <circle cx="33" cy="18" r="3" fill={fill} />
          <circle cx="24" cy="10" r="3" fill={sage} />
        </>
      )}
      {kind === 'pond' && (
        <>
          <ellipse cx="24" cy="27" rx="16" ry="9" fill={sage} stroke={stroke} strokeWidth="1.5" />
          <circle cx="19" cy="26" r="3.5" fill="#6C8A63" />
          <circle cx="29" cy="24" r="3" fill={fill} />
        </>
      )}
    </svg>
  );
}
