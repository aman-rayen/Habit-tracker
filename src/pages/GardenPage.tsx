import React, { useState } from 'react';
import { Award, Check, Lock, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../contexts/AppContext';
import {
  DAILY_GROWTH_POINT_CAP,
  GARDEN_ACHIEVEMENTS,
  GARDEN_AREAS,
  GARDEN_DECORATIONS,
  GARDEN_PLANTS,
  getPlantGrowthStage,
} from '../services/garden/gardenEngine';
import {
  DecorationIcon,
  PlantIllustration,
} from '../components/garden/BotanicalIllustrations';
import { toDateKey } from '../utils/dateUtils';
import { Button, Card, ProgressBar } from '../components/ui/primitives';

export function GardenPage() {
  const { gardenProgress, setActiveGardenArea, toggleDecorationPlacement } = useApp();
  const [imgError, setImgError] = useState(false);

  const today = toDateKey();
  const earnedToday = gardenProgress.dailyPointsMap[today] || 0;
  const activeArea =
    GARDEN_AREAS.find((a) => a.id === gardenProgress.activeAreaId) || GARDEN_AREAS[0];

  const placedDecorationObjects = GARDEN_DECORATIONS.filter((d) =>
    gardenProgress.placedDecorations.includes(d.id)
  );

  return (
    <div className="space-y-8">
      {/* Scenic Sanctuary Hero */}
      <Card className="overflow-hidden">
        <div className="relative min-h-[260px] sm:min-h-[300px] flex flex-col justify-between">
          {!imgError ? (
            <img
              src="/src/assets/images/garden_sanctuary_meadow_1796611508082.jpg"
              alt="Sunlit terraced botanical herb garden sanctuary watercolor"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ backgroundColor: activeArea.ambientTone }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#223027]/85 via-[#223027]/30 to-[#223027]/20" />

          <div className="relative z-10 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 bg-[#FCFBF6]/90 backdrop-blur-md p-1 rounded-xl border border-[#E4DFCF]">
              {GARDEN_AREAS.map((area) => {
                const unlocked = gardenProgress.unlockedAreaIds.includes(area.id);
                const selected = gardenProgress.activeAreaId === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setActiveGardenArea(area.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#34483C] text-[#F7F4EA] cursor-pointer'
                        : unlocked
                        ? 'text-[#223027] hover:bg-[#EFECE0] cursor-pointer'
                        : 'text-[#86938A] opacity-70 cursor-not-allowed'
                    }`}
                  >
                    {!unlocked && <Lock className="h-3 w-3" />}
                    <span>{area.name}</span>
                    {!unlocked && <span className="tabular-nums">({area.unlockPoints} pts)</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 p-6 sm:p-8 text-[#F7F4EA] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs text-[#F7F4EA]/80">{activeArea.name}</p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold mt-0.5">
                Your Botanical Sanctuary
              </h1>
              <p className="text-sm text-[#F7F4EA]/85 mt-1.5 max-w-2xl">
                {activeArea.description} Missing a day never harms your plants or removes unlocked rewards.
              </p>
            </div>
            <div className="bg-[#FCFBF6]/95 text-[#223027] rounded-2xl px-5 py-3.5 shrink-0 border border-[#E4DFCF]">
              <p className="text-[11px] text-[#5C6B61]">Cumulative Growth Points</p>
              <p className="font-display text-3xl font-bold tabular-nums text-[#34483C]">
                {gardenProgress.totalPoints}
              </p>
              <p className="text-[11px] text-[#6B7A70] tabular-nums mt-0.5">
                Today: {earnedToday} / {DAILY_GROWTH_POINT_CAP} daily fair-play cap
              </p>
            </div>
          </div>
        </div>

        {/* Active Placed Decorations Terrace Strip */}
        {placedDecorationObjects.length > 0 && (
          <div className="px-6 py-4 bg-[#F5F2E7] border-t border-[#E6E1D3] flex flex-wrap items-center gap-5">
            <span className="text-xs font-semibold text-[#34483C]">Placed in Sanctuary:</span>
            {placedDecorationObjects.map((dec) => (
              <div key={dec.id} className="flex items-center gap-2 text-xs text-[#223027]">
                <DecorationIcon kind={dec.kind} unlocked />
                <span className="font-medium">{dec.name}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Plant Collection & 5-Stage Growth */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#223027]">
            Botanical Specimens ({gardenProgress.unlockedPlantIds.length}/{GARDEN_PLANTS.length} unlocked)
          </h2>
          <p className="text-xs text-[#5C6B61] mt-0.5">
            Plants progress gently through Seed, Sprout, Sapling, Blooming, and Canopy stages as your lifetime points grow.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {GARDEN_PLANTS.map((plant) => {
            const unlocked = gardenProgress.unlockedPlantIds.includes(plant.id);
            const stage = getPlantGrowthStage(plant, gardenProgress.totalPoints);
            return (
              <motion.div
                key={plant.id}
                whileHover={unlocked ? { y: -2 } : undefined}
                transition={{ duration: 0.15 }}
              >
                <Card className={`p-5 h-full flex flex-col justify-between ${!unlocked ? 'opacity-75' : ''}`}>
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#5C6B61] mb-2">
                      <span>{unlocked ? `Stage ${stage.stageIndex} · ${stage.label}` : `Unlocks at ${plant.unlockPoints} pts`}</span>
                      {!unlocked && <Lock className="h-3.5 w-3.5 text-[#86938A]" />}
                    </div>
                    <div className="py-3 rounded-2xl bg-[#F5F2E7]/80 mb-3">
                      <PlantIllustration
                        kind={plant.kind}
                        stageIndex={unlocked ? stage.stageIndex : 1}
                        accentColor={plant.accentColor}
                        unlocked={unlocked}
                        size={104}
                      />
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#223027]">
                      {plant.name}
                    </h3>
                    <p className="text-[11px] italic text-[#6B7A70]">{plant.botanicalName}</p>
                    <p className="text-xs text-[#5C6B61] mt-1.5 leading-relaxed">
                      {plant.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EFECE0]">
                    {unlocked ? (
                      <>
                        <div className="flex items-center justify-between text-[11px] text-[#5C6B61] mb-1 tabular-nums">
                          <span>{stage.stageIndex === 5 ? 'Full Canopy Reached' : 'Next stage'}</span>
                          <span>{stage.progressPercent}%</span>
                        </div>
                        <ProgressBar value={stage.progressPercent} ariaLabel={`${plant.name} growth`} />
                      </>
                    ) : (
                      <p className="text-[11px] text-[#6B7A70] tabular-nums">
                        {Math.max(0, plant.unlockPoints - gardenProgress.totalPoints)} more growth points to plant
                      </p>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Decorations & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#223027]">
                Sanctuary Decorations
              </h2>
              <p className="text-xs text-[#5C6B61] mt-0.5">
                Place unlocked architectural accents in your active sanctuary
              </p>
            </div>
            <Sparkles className="h-4 w-4 text-[#B57352]" />
          </div>

          <div className="divide-y divide-[#EFECE0]">
            {GARDEN_DECORATIONS.map((dec) => {
              const unlocked = gardenProgress.unlockedDecorationIds.includes(dec.id);
              const placed = gardenProgress.placedDecorations.includes(dec.id);
              return (
                <div key={dec.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <DecorationIcon kind={dec.kind} unlocked={unlocked} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#223027]">{dec.name}</p>
                      <p className="text-xs text-[#5C6B61]">{dec.description}</p>
                    </div>
                  </div>
                  {unlocked ? (
                    <Button
                      size="sm"
                      variant={placed ? 'primary' : 'outline'}
                      onClick={() => toggleDecorationPlacement(dec.id)}
                    >
                      {placed ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Placed</span>
                        </>
                      ) : (
                        <span>Place</span>
                      )}
                    </Button>
                  ) : (
                    <span className="text-xs text-[#6B7A70] tabular-nums whitespace-nowrap">
                      {dec.unlockPoints} pts
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#223027]">
                Garden Achievements
              </h2>
              <p className="text-xs text-[#5C6B61] mt-0.5">
                Permanent milestones that are never revoked
              </p>
            </div>
            <Award className="h-4 w-4 text-[#6C8A63]" />
          </div>

          <div className="space-y-3">
            {GARDEN_ACHIEVEMENTS.map((ach) => {
              const earned = gardenProgress.unlockedAchievementIds.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`p-3.5 rounded-xl border ${
                    earned
                      ? 'bg-[#E8F0E5]/55 border-[#C4D8BD]'
                      : 'bg-[#F7F4EA]/70 border-[#E6E1D3] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#223027]">{ach.title}</p>
                    <span className="text-xs font-medium text-[#34483C] tabular-nums">
                      {earned ? 'Unlocked' : `${ach.requiredPoints} pts`}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6B61] mt-1">{ach.description}</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
