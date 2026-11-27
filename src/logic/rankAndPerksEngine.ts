import {
  ActiveStatPerks,
  BiomarkerAssessment,
  CharacterStats,
  ComputedRankAssessment,
  HunterTierRank,
  Reward,
  StorePresetCode,
} from '../types/system';
import { PENALTY_CONSTANTS } from './penaltyEngine';
import { SYSTEM_CONFIG } from './systemEngine';

export interface StorePresetDefinition {
  presetCode: StorePresetCode;
  name: string;
  goldCost: number;
}

export const BLUEPRINT_STORE_PRESETS: readonly StorePresetDefinition[] = [
  { presetCode: 'E2-Gaming', name: '[E2-Gaming] 1 Hour of Video Games', goldCost: 50 },
  { presetCode: 'E2-Streaming', name: '[E2-Streaming] 1 Hour of Netflix / YouTube', goldCost: 30 },
  { presetCode: 'E2-CheatMeal', name: '[E2-CheatMeal] Cheat Meal / Junk Food', goldCost: 150 },
  { presetCode: 'E2-Social', name: '[E2-Social] 30 Min Social Media Scrolling', goldCost: 40 },
] as const;

export const RANK_ORDER: readonly HunterTierRank[] = [
  'E-Rank',
  'D-Rank',
  'C-Rank',
  'B-Rank',
  'A-Rank',
  'S-Rank',
] as const;

export function createDefaultBiomarkers(): BiomarkerAssessment {
  return {
    restingHeartRateBpm: null,
    vo2Max: null,
    maxPlankSeconds: null,
    bestFocusMinutes: 0,
    lastUpdatedDate: null,
  };
}

export function createDefaultBlueprintRewards(): Reward[] {
  return BLUEPRINT_STORE_PRESETS.map((preset, index) => ({
    id: index + 1,
    name: preset.name,
    goldCost: preset.goldCost,
    purchaseCount: 0,
    presetCode: preset.presetCode,
  }));
}

export function mergeBlueprintPresets(
  existingRewards: Reward[],
  nextRewardId: number,
): { rewards: Reward[]; nextRewardId: number; addedCount: number } {
  const existingCodes = new Set(
    existingRewards.map((r) => r.presetCode).filter(Boolean),
  );
  let cursor = nextRewardId;
  const additions: Reward[] = [];

  for (const preset of BLUEPRINT_STORE_PRESETS) {
    if (!existingCodes.has(preset.presetCode)) {
      additions.push({
        id: cursor++,
        name: preset.name,
        goldCost: preset.goldCost,
        purchaseCount: 0,
        presetCode: preset.presetCode,
      });
    }
  }

  return {
    rewards: [...existingRewards, ...additions],
    nextRewardId: cursor,
    addedCount: additions.length,
  };
}

/**
 * [R2] Resting Heart Rate (bpm):
 * E-Rank: > 75 | C-Rank: 65-70 | S-Rank: < 50
 */
export function scoreRhrRank(rhrBpm: number): HunterTierRank {
  if (rhrBpm < 50) return 'S-Rank';
  if (rhrBpm <= 57) return 'A-Rank';
  if (rhrBpm <= 64) return 'B-Rank';
  if (rhrBpm <= 70) return 'C-Rank';
  if (rhrBpm <= 75) return 'D-Rank';
  return 'E-Rank';
}

/**
 * [R2] VO2 Max:
 * E-Rank: < 35 | C-Rank: 40-45 | S-Rank: > 55
 */
export function scoreVo2Rank(vo2Max: number): HunterTierRank {
  if (vo2Max > 55) return 'S-Rank';
  if (vo2Max >= 50) return 'A-Rank';
  if (vo2Max >= 46) return 'B-Rank';
  if (vo2Max >= 40) return 'C-Rank';
  if (vo2Max >= 35) return 'D-Rank';
  return 'E-Rank';
}

/**
 * [R2] Plank Hold (seconds):
 * E-Rank: < 60s (< 1 min) | C-Rank: 150s (2.5 min) | S-Rank: >= 300s (5+ min)
 */
export function scorePlankRank(plankSeconds: number): HunterTierRank {
  if (plankSeconds >= 300) return 'S-Rank';
  if (plankSeconds >= 240) return 'A-Rank';
  if (plankSeconds >= 180) return 'B-Rank';
  if (plankSeconds >= 150) return 'C-Rank';
  if (plankSeconds >= 60) return 'D-Rank';
  return 'E-Rank';
}

/**
 * [R3] Cognitive Focus Rank (100% phone-free deep work minutes):
 * E-Rank: < 20 min | S-Rank: >= 90 min
 */
export function scoreCognitiveRank(bestFocusMinutes: number): HunterTierRank {
  if (bestFocusMinutes >= 90) return 'S-Rank';
  if (bestFocusMinutes >= 75) return 'A-Rank';
  if (bestFocusMinutes >= 60) return 'B-Rank';
  if (bestFocusMinutes >= 45) return 'C-Rank';
  if (bestFocusMinutes >= 20) return 'D-Rank';
  return 'E-Rank';
}

function averageRanks(ranks: HunterTierRank[]): HunterTierRank {
  if (ranks.length === 0) return 'E-Rank';
  const sum = ranks.reduce((acc, r) => acc + RANK_ORDER.indexOf(r), 0);
  const avgIdx = Math.round(sum / ranks.length);
  return RANK_ORDER[Math.max(0, Math.min(RANK_ORDER.length - 1, avgIdx))];
}

export function evaluateBiomarkerRanks(
  biomarkers: BiomarkerAssessment,
): ComputedRankAssessment {
  const rhrRank =
    biomarkers.restingHeartRateBpm !== null && biomarkers.restingHeartRateBpm > 0
      ? scoreRhrRank(biomarkers.restingHeartRateBpm)
      : null;
  const vo2Rank =
    biomarkers.vo2Max !== null && biomarkers.vo2Max > 0
      ? scoreVo2Rank(biomarkers.vo2Max)
      : null;
  const plankRank =
    biomarkers.maxPlankSeconds !== null && biomarkers.maxPlankSeconds > 0
      ? scorePlankRank(biomarkers.maxPlankSeconds)
      : null;

  const physicalMetrics = [rhrRank, vo2Rank, plankRank].filter(
    (r): r is HunterTierRank => r !== null,
  );
  const physicalRank = averageRanks(physicalMetrics);
  const cognitiveRank = scoreCognitiveRank(biomarkers.bestFocusMinutes);

  const overallBiomarkerRank =
    physicalMetrics.length > 0
      ? averageRanks([physicalRank, cognitiveRank])
      : cognitiveRank;

  return {
    physicalRank,
    cognitiveRank,
    overallBiomarkerRank,
    rhrRank,
    vo2Rank,
    plankRank,
  };
}

/**
 * [S] Active Stat Perks:
 * - STR: Reduces Survival Quest squat target (-2 per STR above 10, min 50 squats)
 * - VIT: +2% detox recovery speedup per VIT above 10 (max 30%), +1 Streak Protection Shield per +5 VIT (max 3)
 * - AGI: +2% cardio/step pace efficiency per AGI above 10 (max 40%)
 * - INT: +5% Deep Raid Gold & XP multiplier per INT above 10 (max 2.0x)
 * - SEN: Distraction Shield — -2% Store Gold Tax (max 30%) & +2 free distraction min/day (max 30m) per SEN above 10
 */
export function computeActiveStatPerks(
  stats: CharacterStats,
  vitShieldsUsed: number = 0,
): ActiveStatPerks {
  const base = SYSTEM_CONFIG.STARTING_STAT_VAL;
  const strBonus = Math.max(0, Math.floor(stats.str) - base);
  const vitBonus = Math.max(0, Math.floor(stats.vit) - base);
  const agiBonus = Math.max(0, Math.floor(stats.agi) - base);
  const intBonus = Math.max(0, Math.floor(stats.intel) - base);
  const senBonus = Math.max(0, Math.floor(stats.sen) - base);

  const survivalSquatReduction = Math.min(50, strBonus * 2);
  const survivalSquatTarget = Math.max(
    50,
    PENALTY_CONSTANTS.SURVIVAL_SQUATS_TARGET - survivalSquatReduction,
  );

  const vitMaxShields = Math.min(3, Math.floor(vitBonus / 5));
  const vitAvailableShields = Math.max(0, vitMaxShields - Math.max(0, vitShieldsUsed));
  const vitDetoxSpeedBonusPercent = Math.min(30, vitBonus * 2);
  const survivalMeditationSeconds = Math.max(
    600,
    Math.round(
      PENALTY_CONSTANTS.SURVIVAL_MEDITATION_SECONDS * (1 - vitDetoxSpeedBonusPercent / 100),
    ),
  );

  const agiPaceBonusPercent = Math.min(40, agiBonus * 2);
  const calisthenicsRestSeconds = Math.max(
    15,
    Math.round(30 * (1 - agiPaceBonusPercent / 100)),
  );

  const intFocusMultiplier = Math.round((1 + Math.min(1.0, intBonus * 0.05)) * 100) / 100;

  const senGoldTaxDiscountPercent = Math.min(30, senBonus * 2);
  const senFreeDistractionMinutesPerDay = Math.min(30, senBonus * 2);

  return {
    survivalSquatTarget,
    survivalSquatReduction,
    vitMaxShields,
    vitAvailableShields,
    vitDetoxSpeedBonusPercent,
    survivalMeditationSeconds,
    agiPaceBonusPercent,
    calisthenicsRestSeconds,
    intFocusMultiplier,
    senGoldTaxDiscountPercent,
    senFreeDistractionMinutesPerDay,
  };
}

export function calculateDiscountedRewardCost(
  baseCost: number,
  senDiscountPercent: number,
): number {
  const safeBase = Math.max(1, Math.round(baseCost));
  const clampedDiscount = Math.max(0, Math.min(30, senDiscountPercent));
  return Math.max(1, Math.round(safeBase * (1 - clampedDiscount / 100)));
}
