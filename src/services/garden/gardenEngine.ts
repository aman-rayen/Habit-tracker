import type { GardenProgress } from '../../types';
import { toDateKey } from '../../utils/dateUtils';

export interface GardenPlantSpec {
  id: string;
  name: string;
  botanicalName: string;
  unlockPoints: number;
  description: string;
  accentColor: string;
  kind: 'herb' | 'fern' | 'lavender' | 'olive' | 'camellia' | 'bonsai';
}

export interface GardenDecorationSpec {
  id: string;
  name: string;
  unlockPoints: number;
  description: string;
  kind: 'bench' | 'lantern' | 'stepping_stones' | 'birdbath' | 'trellis' | 'pond';
}

export interface GardenAreaSpec {
  id: string;
  name: string;
  unlockPoints: number;
  description: string;
  ambientTone: string;
}

export interface GardenAchievementSpec {
  id: string;
  title: string;
  description: string;
  requiredPoints: number;
}

export const DAILY_GROWTH_POINT_CAP = 80;
export const POINTS_PER_HABIT = 12;
export const POINTS_PER_TASK = 8;
export const POINTS_PER_FOCUS_SESSION = 15;
export const POINTS_PER_MILESTONE = 25;

export const GARDEN_PLANTS: GardenPlantSpec[] = [
  {
    id: 'plant_sage',
    name: 'Garden Sage',
    botanicalName: 'Salvia officinalis',
    unlockPoints: 0,
    description: 'Resilient silver-green herb that welcomes every fresh beginning.',
    accentColor: '#7B9B73',
    kind: 'herb',
  },
  {
    id: 'plant_fern',
    name: 'Woodland Fern',
    botanicalName: 'Dryopteris filix-mas',
    unlockPoints: 40,
    description: 'Unfurls lush fronds as your steady daily rhythm takes root.',
    accentColor: '#4E7458',
    kind: 'fern',
  },
  {
    id: 'plant_lavender',
    name: 'English Lavender',
    botanicalName: 'Lavandula angustifolia',
    unlockPoints: 100,
    description: 'Fragrant spikes earned through calm, consistent focus sessions.',
    accentColor: '#8B7BA8',
    kind: 'lavender',
  },
  {
    id: 'plant_olive',
    name: 'Dwarf Olive Tree',
    botanicalName: 'Olea europaea',
    unlockPoints: 180,
    description: 'A timeless Mediterranean tree symbolizing long-term endurance.',
    accentColor: '#6C8A63',
    kind: 'olive',
  },
  {
    id: 'plant_camellia',
    name: 'Peach Camellia',
    botanicalName: 'Camellia japonica',
    unlockPoints: 280,
    description: 'Soft peach blossoms opening across seasons of sustained effort.',
    accentColor: '#D68E6C',
    kind: 'camellia',
  },
  {
    id: 'plant_bonsai',
    name: 'Ancient Cedar Bonsai',
    botanicalName: 'Cedrus libani',
    unlockPoints: 420,
    description: 'Sculpted over months of patience, clarity, and gentle discipline.',
    accentColor: '#34483C',
    kind: 'bonsai',
  },
];

export const GARDEN_DECORATIONS: GardenDecorationSpec[] = [
  {
    id: 'dec_stones',
    name: 'Limestone Stepping Stones',
    unlockPoints: 25,
    description: 'A quiet path winding through your terrace beds.',
    kind: 'stepping_stones',
  },
  {
    id: 'dec_lantern',
    name: 'Stone Garden Lantern',
    unlockPoints: 90,
    description: 'Warm amber glow for evening reflections.',
    kind: 'lantern',
  },
  {
    id: 'dec_bench',
    name: 'Cedar Reading Bench',
    unlockPoints: 160,
    description: 'A resting spot overlooking the sunlit herb terrace.',
    kind: 'bench',
  },
  {
    id: 'dec_birdbath',
    name: 'Terracotta Birdbath',
    unlockPoints: 240,
    description: 'Invites songbirds into your sanctuary.',
    kind: 'birdbath',
  },
  {
    id: 'dec_trellis',
    name: 'Wrought Iron Arch',
    unlockPoints: 340,
    description: 'Frames the passage into deeper garden terraces.',
    kind: 'trellis',
  },
  {
    id: 'dec_pond',
    name: 'Still Lily Pond',
    unlockPoints: 480,
    description: 'Mirrors the sky beside your oldest botanical specimens.',
    kind: 'pond',
  },
];

export const GARDEN_AREAS: GardenAreaSpec[] = [
  {
    id: 'area_courtyard',
    name: 'Sunlit Herb Courtyard',
    unlockPoints: 0,
    description: 'Your starting limestone terrace lined with clay pots.',
    ambientTone: '#F7F4EA',
  },
  {
    id: 'area_conservatory',
    name: 'Glasshouse Conservatory',
    unlockPoints: 150,
    description: 'A bright botanical sanctuary bathed in diffused morning light.',
    ambientTone: '#EFF5EC',
  },
  {
    id: 'area_meadow',
    name: 'Hillside Cypress Meadow',
    unlockPoints: 320,
    description: 'Expansive terraced hills overlooking a calm valley.',
    ambientTone: '#F6EFE6',
  },
];

export const GARDEN_ACHIEVEMENTS: GardenAchievementSpec[] = [
  {
    id: 'ach_first_sprout',
    title: 'First Sprout',
    description: 'Earn your first 10 growth points from a completed habit or task.',
    requiredPoints: 10,
  },
  {
    id: 'ach_steady_gardener',
    title: 'Steady Gardener',
    description: 'Reach 75 cumulative growth points without losing past rewards.',
    requiredPoints: 75,
  },
  {
    id: 'ach_conservatory_keeper',
    title: 'Conservatory Keeper',
    description: 'Unlock the Glasshouse Conservatory at 150 growth points.',
    requiredPoints: 150,
  },
  {
    id: 'ach_botanical_curator',
    title: 'Botanical Curator',
    description: 'Reach 300 growth points and cultivate blooming perennials.',
    requiredPoints: 300,
  },
  {
    id: 'ach_sanctuary_master',
    title: 'Sanctuary Steward',
    description: 'Reach 500 growth points and nurture an enduring cedar canopy.',
    requiredPoints: 500,
  },
];

export type GrowthStageName = 'Seed' | 'Sprout' | 'Sapling' | 'Blooming' | 'Canopy';

export interface PlantGrowthStage {
  stageIndex: 1 | 2 | 3 | 4 | 5;
  label: GrowthStageName;
  progressPercent: number;
}

/**
 * Computes a plant's visual growth stage (1..5) based on total points earned past its unlock threshold.
 * Missing a day NEVER decreases stage or kills plants.
 */
export function getPlantGrowthStage(plant: GardenPlantSpec, totalPoints: number): PlantGrowthStage {
  const surplus = Math.max(0, totalPoints - plant.unlockPoints);
  if (surplus >= 200) return { stageIndex: 5, label: 'Canopy', progressPercent: 100 };
  if (surplus >= 120) {
    return {
      stageIndex: 4,
      label: 'Blooming',
      progressPercent: Math.round(((surplus - 120) / 80) * 100),
    };
  }
  if (surplus >= 60) {
    return {
      stageIndex: 3,
      label: 'Sapling',
      progressPercent: Math.round(((surplus - 60) / 60) * 100),
    };
  }
  if (surplus >= 20) {
    return {
      stageIndex: 2,
      label: 'Sprout',
      progressPercent: Math.round(((surplus - 20) / 40) * 100),
    };
  }
  return {
    stageIndex: 1,
    label: 'Seed',
    progressPercent: Math.round((surplus / 20) * 100),
  };
}

export function createInitialGardenProgress(userId: string): GardenProgress {
  return {
    id: 'main',
    userId,
    totalPoints: 0,
    unlockedPlantIds: ['plant_sage'],
    unlockedDecorationIds: [],
    unlockedAreaIds: ['area_courtyard'],
    unlockedAchievementIds: [],
    placedDecorations: [],
    activeAreaId: 'area_courtyard',
    awardedKeys: [],
    dailyPointsMap: {},
    updatedAt: new Date().toISOString(),
  };
}

export interface AwardResult {
  garden: GardenProgress;
  pointsAwarded: number;
  reason: 'awarded' | 'already_awarded' | 'daily_cap_reached';
  newlyUnlocked: string[];
}

/**
 * Pure non-punitive garden point awarding function:
 * 1. Prevents repeated toggle farming via deterministic `activityKey` (e.g., `habit:${id}:${date}`).
 * 2. Enforces a fair daily cap (`DAILY_GROWTH_POINT_CAP`) so trivial spam can't generate infinite points.
 * 3. Never subtracts points or revokes previously unlocked plants, decorations, areas, or achievements.
 */
export function awardGardenPoints(
  current: GardenProgress,
  activityKey: string,
  basePoints: number,
  dateKey: string = toDateKey()
): AwardResult {
  if (current.awardedKeys.includes(activityKey)) {
    return {
      garden: current,
      pointsAwarded: 0,
      reason: 'already_awarded',
      newlyUnlocked: [],
    };
  }

  const earnedToday = current.dailyPointsMap[dateKey] || 0;
  const remainingToday = Math.max(0, DAILY_GROWTH_POINT_CAP - earnedToday);

  if (remainingToday <= 0) {
    return {
      garden: current,
      pointsAwarded: 0,
      reason: 'daily_cap_reached',
      newlyUnlocked: [],
    };
  }

  const pointsAwarded = Math.min(basePoints, remainingToday);
  const newTotal = current.totalPoints + pointsAwarded;

  const newlyUnlocked: string[] = [];

  const unlockedPlantIds = Array.from(
    new Set([
      ...current.unlockedPlantIds,
      ...GARDEN_PLANTS.filter((p) => {
        const unlocksNow = newTotal >= p.unlockPoints && !current.unlockedPlantIds.includes(p.id);
        if (unlocksNow) newlyUnlocked.push(p.name);
        return newTotal >= p.unlockPoints;
      }).map((p) => p.id),
    ])
  );

  const unlockedDecorationIds = Array.from(
    new Set([
      ...current.unlockedDecorationIds,
      ...GARDEN_DECORATIONS.filter((d) => {
        const unlocksNow =
          newTotal >= d.unlockPoints && !current.unlockedDecorationIds.includes(d.id);
        if (unlocksNow) newlyUnlocked.push(d.name);
        return newTotal >= d.unlockPoints;
      }).map((d) => d.id),
    ])
  );

  const unlockedAreaIds = Array.from(
    new Set([
      ...current.unlockedAreaIds,
      ...GARDEN_AREAS.filter((a) => {
        const unlocksNow = newTotal >= a.unlockPoints && !current.unlockedAreaIds.includes(a.id);
        if (unlocksNow) newlyUnlocked.push(a.name);
        return newTotal >= a.unlockPoints;
      }).map((a) => a.id),
    ])
  );

  const unlockedAchievementIds = Array.from(
    new Set([
      ...current.unlockedAchievementIds,
      ...GARDEN_ACHIEVEMENTS.filter((a) => {
        const unlocksNow =
          newTotal >= a.requiredPoints && !current.unlockedAchievementIds.includes(a.id);
        if (unlocksNow) newlyUnlocked.push(a.title);
        return newTotal >= a.requiredPoints;
      }).map((a) => a.id),
    ])
  );

  // Keep awardedKeys bounded (latest 500 keys) to respect Firestore document size limits
  const nextAwardedKeys = [...current.awardedKeys, activityKey].slice(-500);

  // Keep last 90 days of dailyPointsMap
  const sortedDates = Object.keys(current.dailyPointsMap).sort();
  const trimmedMap: Record<string, number> = {};
  for (const dk of sortedDates.slice(-89)) {
    trimmedMap[dk] = current.dailyPointsMap[dk];
  }
  trimmedMap[dateKey] = earnedToday + pointsAwarded;

  const updated: GardenProgress = {
    ...current,
    totalPoints: newTotal,
    unlockedPlantIds,
    unlockedDecorationIds,
    unlockedAreaIds,
    unlockedAchievementIds,
    awardedKeys: nextAwardedKeys,
    dailyPointsMap: trimmedMap,
    updatedAt: new Date().toISOString(),
  };

  return {
    garden: updated,
    pointsAwarded,
    reason: 'awarded',
    newlyUnlocked,
  };
}
