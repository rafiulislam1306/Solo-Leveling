import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_STORE_PRESETS,
  calculateDiscountedRewardCost,
  computeActiveStatPerks,
  createDefaultBiomarkers,
  createDefaultBlueprintRewards,
  evaluateBiomarkerRanks,
  mergeBlueprintPresets,
  scoreCognitiveRank,
  scorePlankRank,
  scoreRhrRank,
  scoreVo2Rank,
} from './rankAndPerksEngine';
import { completeDeepRaidQuest, createDefaultDailyCoreRecord } from './dailyCoreEngine';
import { activatePenaltyZone, deployVitStreakShield } from './penaltyEngine';
import { createDefaultStats, purchaseRewardAction } from './systemEngine';

test('[R2] Physical Biomarker Ranks match exact blueprint standards (E / C / S)', () => {
  // E-Rank: RHR > 75 | VO2 < 35 | Plank < 60s
  assert.equal(scoreRhrRank(78), 'E-Rank');
  assert.equal(scoreVo2Rank(32), 'E-Rank');
  assert.equal(scorePlankRank(45), 'E-Rank');

  // C-Rank: RHR 65-70 | VO2 40-45 | Plank 150s (2.5m)
  assert.equal(scoreRhrRank(68), 'C-Rank');
  assert.equal(scoreVo2Rank(42), 'C-Rank');
  assert.equal(scorePlankRank(150), 'C-Rank');

  // S-Rank: RHR < 50 | VO2 > 55 | Plank >= 300s (5+ min)
  assert.equal(scoreRhrRank(48), 'S-Rank');
  assert.equal(scoreVo2Rank(58), 'S-Rank');
  assert.equal(scorePlankRank(305), 'S-Rank');

  const sAssessment = evaluateBiomarkerRanks({
    restingHeartRateBpm: 48,
    vo2Max: 58,
    maxPlankSeconds: 300,
    bestFocusMinutes: 90,
    lastUpdatedDate: '2026-11-27',
  });
  assert.equal(sAssessment.physicalRank, 'S-Rank');
  assert.equal(sAssessment.cognitiveRank, 'S-Rank');
  assert.equal(sAssessment.overallBiomarkerRank, 'S-Rank');
});

test('[R3] Cognitive Rank matches <20m E-Rank and >=90m S-Rank thresholds', () => {
  assert.equal(scoreCognitiveRank(15), 'E-Rank');
  assert.equal(scoreCognitiveRank(20), 'D-Rank');
  assert.equal(scoreCognitiveRank(45), 'C-Rank');
  assert.equal(scoreCognitiveRank(90), 'S-Rank');
  assert.equal(evaluateBiomarkerRanks(createDefaultBiomarkers()).cognitiveRank, 'E-Rank');
});

test('[S] Active Stat Perks scale STR squats, VIT shields, INT focus multiplier, and SEN Gold Tax discount', () => {
  const basePerks = computeActiveStatPerks(createDefaultStats(), 0);
  assert.equal(basePerks.survivalSquatTarget, 100);
  assert.equal(basePerks.vitMaxShields, 0);
  assert.equal(basePerks.intFocusMultiplier, 1);
  assert.equal(basePerks.senGoldTaxDiscountPercent, 0);
  assert.equal(basePerks.senFreeDistractionMinutesPerDay, 0);

  const highStats = {
    ...createDefaultStats(),
    str: 15, // -10 squats -> 90
    vit: 20, // 2 shields, +20% detox
    agi: 14, // +8% pace
    intel: 20, // 1.5x focus multiplier
    sen: 20, // -20% store tax, 20m free distraction
  };
  const perks = computeActiveStatPerks(highStats, 0);
  assert.equal(perks.survivalSquatTarget, 90);
  assert.equal(perks.vitMaxShields, 2);
  assert.equal(perks.vitAvailableShields, 2);
  assert.equal(perks.vitDetoxSpeedBonusPercent, 20);
  assert.equal(perks.intFocusMultiplier, 1.5);
  assert.equal(perks.senGoldTaxDiscountPercent, 20);
  assert.equal(perks.senFreeDistractionMinutesPerDay, 20);

  // INT multiplier boosts 90m Deep Raid Focus Gold: 18 * 1.5 = 27 G (+ 10 G quest = 37 G)
  const raidRes = completeDeepRaidQuest(
    highStats,
    createDefaultDailyCoreRecord('2026-11-27', 'A', 5000),
    90,
    perks.intFocusMultiplier,
  );
  assert.equal(raidRes.record.f1GoldMinted, 27);
  assert.equal(raidRes.stats.gold, 37);

  // SEN discount lowers 50G gaming to 40G
  assert.equal(calculateDiscountedRewardCost(50, perks.senGoldTaxDiscountPercent), 40);
  const shopRes = purchaseRewardAction(
    { ...highStats, gold: 45 },
    createDefaultBlueprintRewards(),
    1, // 50G Gaming -> 40G with 20% SEN discount
    perks.senGoldTaxDiscountPercent,
  );
  assert.equal(shopRes.stats.gold, 5);
  assert.equal(shopRes.notification?.type, 'REWARD_PURCHASED');

  // VIT Streak Protection Shield refunds -50G penalty and lifts Penalty Zone
  const pen = activatePenaltyZone({ ...highStats, gold: 10 }, [], {
    sourceDate: '2026-11-26',
    activeDate: '2026-11-27',
    failedCount: 2,
    nowMs: 1_700_000_000_000,
  });
  assert.equal(pen.stats.gold, -40);
  const shielded = deployVitStreakShield(
    pen.stats,
    pen.penaltyZone,
    perks.vitAvailableShields,
    0,
    pen.historyLog,
    '2026-11-27',
    1_700_000_010_000,
  );
  assert.equal(shielded.stats.gold, 10);
  assert.equal(shielded.penaltyZone.isActive, false);
  assert.equal(shielded.vitShieldsUsed, 1);
  assert.equal(shielded.notification?.type, 'VIT_SHIELD_DEPLOYED');
});

test('[E2] Blueprint store presets match exact prices (50/30/150/40) and merge idempotently', () => {
  assert.deepEqual(
    BLUEPRINT_STORE_PRESETS.map((p) => p.goldCost),
    [50, 30, 150, 40],
  );
  const first = mergeBlueprintPresets([], 1);
  assert.equal(first.addedCount, 4);
  assert.equal(first.rewards.length, 4);

  const second = mergeBlueprintPresets(first.rewards, first.nextRewardId);
  assert.equal(second.addedCount, 0);
  assert.equal(second.rewards.length, 4);
});
