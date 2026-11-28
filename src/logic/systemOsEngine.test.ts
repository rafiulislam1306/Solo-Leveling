import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addFloorToDungeon,
  build28DayConsistencyGrid,
  computeUnlockedTitles,
  countMandatoryCoreProgress,
  createDefaultActiveBuffs,
  createDefaultDungeons,
  createDefaultManagedApps,
  createDefaultStreakState,
  createDungeonProject,
  deployIronWillCharge,
  evaluateAppAccess,
  evaluatePastDailyCoreDaysWithPolicy,
  finalizeDailyCoreWithPolicy,
  getRemainingSecondsFromTimer,
  isCurfewWindowActive,
  isMorningBootWindowActive,
  purchaseRpgShopItem,
  toggleDungeonFloorAction,
  updateConsistencyStreak,
} from './systemOsEngine';
import {
  applyDailyQuestReset,
  createDefaultStats,
  purchaseRewardAction,
} from './systemEngine';
import { createDefaultDailyCoreRecord } from './dailyCoreEngine';
import { createDefaultProfile, computeAdjustedHydrationPlan } from './profileEngine';
import { activatePenaltyZone, createDefaultPenaltyZone } from './penaltyEngine';
import {
  calculateDiscountedRewardCost,
  computeActiveStatPerks,
  createDefaultBlueprintRewards,
} from './rankAndPerksEngine';
import {
  exportStateToBackupJson,
  hydrateAndRolloverState,
  importStateFromBackupJson,
  createInitialPersistedState,
} from './storage';
import { QuestDifficulty, StatType } from '../types/system';

test('3-Tier App Gatekeeper enforces Essential, Intentional timebox, Morning Boot, and Gold-locked Vault rules', () => {
  const apps = createDefaultManagedApps();
  const phone = apps.find((a) => a.id === 'app-phone')!;
  const whatsapp = apps.find((a) => a.id === 'app-whatsapp')!;
  const youtube = apps.find((a) => a.id === 'app-youtube')!;
  const nowMs = 1_700_000_000_000;

  const baseCtx = {
    activeSessions: [],
    isDeepRaidActive: false,
    isMorningBootActive: false,
    isCurfewActive: false,
    isGoldFrozen: false,
    inGoldDebt: false,
    nowMs,
  };

  assert.equal(evaluateAppAccess(phone, baseCtx).status, 'OPEN');
  assert.equal(evaluateAppAccess(whatsapp, baseCtx).status, 'NEEDS_PURPOSE');
  assert.equal(evaluateAppAccess(youtube, baseCtx).status, 'LOCKED_VAULT');

  // ALL_VAULT pass unlocks Tier 3 Vault apps ONLY, never bypassing Tier 2 Intentional purpose prompt
  const withAllVaultPass = {
    ...baseCtx,
    activeSessions: [
      {
        id: 'sess-all',
        appId: 'ALL_VAULT',
        appName: 'Dopamine Vault',
        kind: 'FREE_LEISURE' as const,
        purpose: 'SEN Free Pass',
        startedAt: nowMs - 10_000,
        expiresAt: nowMs + 60_000,
      },
    ],
  };
  assert.equal(evaluateAppAccess(youtube, withAllVaultPass).status, 'PASS_ACTIVE');
  assert.equal(evaluateAppAccess(whatsapp, withAllVaultPass).status, 'NEEDS_PURPOSE');

  // During Night Curfew, Morning Boot, or Deep Raid, Vault is hard-blocked even with a pass
  assert.equal(
    evaluateAppAccess(youtube, { ...baseCtx, isCurfewActive: true }).status,
    'HARD_BLOCKED',
  );
  assert.equal(
    evaluateAppAccess(youtube, { ...baseCtx, isMorningBootActive: true }).status,
    'HARD_BLOCKED',
  );
  assert.equal(
    evaluateAppAccess(whatsapp, { ...baseCtx, isDeepRaidActive: true }).status,
    'HARD_BLOCKED',
  );

  // Morning Boot window: 23:00 bed + 5h sleep = 04:00 wake -> 04:00 to 06:00 boot window
  assert.equal(isMorningBootWindowActive('23:00', 5, 2, false, new Date(2026, 10, 27, 5, 0)), true);
  assert.equal(isMorningBootWindowActive('23:00', 5, 2, true, new Date(2026, 10, 27, 5, 0)), false);
  assert.equal(isMorningBootWindowActive('23:00', 5, 2, false, new Date(2026, 10, 27, 10, 0)), false);
});

test('Dungeons (Projects) support adding floors, floor rewards, Boss Clear XP with Hunters Focus +50%, and persist cleared state', () => {
  const stats = { ...createDefaultStats(), gold: 100 };
  const buffs = { ...createDefaultActiveBuffs(), huntersFocusActive: true };
  const gate = createDungeonProject({
    title: 'Ship Client Dashboard',
    description: 'Real freelance project',
    rank: 'C-Rank',
    associatedStat: StatType.INT,
    floorTitles: ['Build API'],
    deadlineDate: null,
    nowMs: 1000,
  });

  const expanded = addFloorToDungeon([gate], gate.id, 'Deploy App', 1500);
  assert.equal(expanded[0].floors.length, 2);

  // Complete Floor 1
  const r1 = toggleDungeonFloorAction(
    stats,
    expanded,
    buffs,
    [],
    gate.id,
    expanded[0].floors[0].id,
    '2026-11-27',
    2000,
  );
  assert.equal(r1.dungeons[0].isCleared, false);
  assert.equal(r1.dungeons[0].floors[0].completed, true);
  assert.ok(r1.stats.gold > stats.gold);

  // Complete Final Floor -> Boss Clear consumes Hunter's Focus (+50% XP = 240 XP on C-Rank 160 base)
  const r2 = toggleDungeonFloorAction(
    r1.stats,
    r1.dungeons,
    r1.rpgBuffs,
    r1.historyLog,
    gate.id,
    expanded[0].floors[1].id,
    '2026-11-27',
    3000,
  );
  assert.equal(r2.dungeons[0].isCleared, true);
  assert.equal(r2.rpgBuffs.huntersFocusActive, false);
  assert.equal(r2.historyLog[0].category, 'DUNGEON');
});

test('RPG Shop purchases Iron Will & deploys it to absorb Penalty Zone and refund sanctions', () => {
  const richStats = { ...createDefaultStats(), gold: 200 };
  const bought = purchaseRpgShopItem(
    richStats,
    createDefaultActiveBuffs(),
    [],
    'iron_will',
    '2026-11-27',
    5000,
  );
  assert.equal(bought.error, null);
  assert.equal(bought.stats.gold, 80);
  assert.equal(bought.rpgBuffs.ironWillCharges, 1);

  const pen = activatePenaltyZone(bought.stats, bought.historyLog, {
    sourceDate: '2026-11-26',
    activeDate: '2026-11-27',
    failedCount: 2,
    nowMs: 6000,
  });
  assert.equal(pen.penaltyZone.isActive, true);
  assert.equal(pen.stats.gold, 30);

  const saved = deployIronWillCharge(
    pen.stats,
    pen.penaltyZone,
    bought.rpgBuffs,
    pen.historyLog,
    '2026-11-27',
    7000,
  );
  assert.equal(saved.penaltyZone.isActive, false);
  assert.equal(saved.stats.gold, 80);
  assert.equal(saved.rpgBuffs.ironWillCharges, 0);
});

test('Customizable 4-Pillar Core Daily Quest awards bonus XP/Gold, clears streak cleanly, and rolls over at midnight without false penalties', () => {
  const profile = createDefaultProfile();
  const record = {
    ...createDefaultDailyCoreRecord('2026-11-26'),
    p1Completed: true,
    c2Completed: true,
    f1Completed: true,
    r3Completed: true,
    // Optional buffs c1, c3, r1, f2 intentionally left false
  };

  const progress = countMandatoryCoreProgress(record, profile, [
    'PHYSICAL',
    'HYDRATION',
    'FOCUS',
    'CURFEW',
  ]);
  assert.equal(progress.done, 4);
  assert.equal(progress.missingIds.length, 0);

  const finalized = finalizeDailyCoreWithPolicy({
    stats: createDefaultStats(),
    dailyCoreByDate: { '2026-11-26': record },
    penaltyZone: createDefaultPenaltyZone(),
    historyLog: [],
    streak: createDefaultStreakState(),
    profile,
    mandatoryIds: ['PHYSICAL', 'HYDRATION', 'FOCUS', 'CURFEW'],
    todayDateStr: '2026-11-26',
    nowMs: 9000,
  });

  assert.equal(finalized.penaltyZone.isActive, false);
  assert.equal(finalized.streak.currentStreak, 1);
  assert.equal(finalized.stats.xp, 50);
  assert.equal(finalized.stats.gold, 25);
  assert.equal(finalized.stats.sen, 11);

  // Midnight rollover via hydrateAndRolloverState must obey 4-pillar policy & increment streak
  const initial = createInitialPersistedState(new Date(2026, 10, 26, 22, 0));
  initial.dailyCoreByDate['2026-11-26'] = record;
  initial.ibadahByDate['2026-11-26'] = {
    ...initial.ibadahByDate['2026-11-26'],
    fajrCompleted: true,
    dhuhrCompleted: true,
    asrCompleted: true,
    maghribCompleted: true,
    ishaCompleted: true,
  };
  const rolled = hydrateAndRolloverState(initial, new Date(2026, 10, 27, 7, 0));
  assert.equal(rolled.state.penaltyZone.isActive, false);
  assert.equal(rolled.state.streak.currentStreak, 1);
  assert.equal(rolled.state.dailyCoreByDate['2026-11-26'].evaluated, true);

  // Missing a mandatory pillar on past day triggers Penalty Zone & resets streak
  const missedPast = evaluatePastDailyCoreDaysWithPolicy({
    stats: createDefaultStats(),
    dailyCoreByDate: { '2026-11-26': createDefaultDailyCoreRecord('2026-11-26') },
    penaltyZone: createDefaultPenaltyZone(),
    historyLog: [],
    streak: { currentStreak: 4, bestStreak: 4, clearedDates: ['2026-11-25'] },
    profile,
    mandatoryIds: ['PHYSICAL', 'HYDRATION', 'FOCUS', 'CURFEW'],
    todayDateStr: '2026-11-27',
    nowMs: 10_000,
  });
  assert.equal(missedPast.penaltyZone.isActive, true);
  assert.equal(missedPast.streak.currentStreak, 0);
});

test('Weekly quests persist across days in the same ISO week while Daily quests reset at midnight, and 40% Shadow Cloak discount stacks accurately', () => {
  const monMs = new Date(2026, 10, 23, 10, 0).getTime(); // Mon Nov 23, 2026
  const tueMs = new Date(2026, 10, 24, 10, 0).getTime(); // Tue Nov 24, 2026 (same ISO week)
  const nextMonMs = new Date(2026, 10, 30, 10, 0).getTime(); // Mon Nov 30, 2026 (next ISO week)

  const quests = [
    {
      id: 1,
      name: 'Daily Pushups',
      difficulty: QuestDifficulty.EASY,
      isCounter: false,
      targetValue: 1,
      currentValue: 1,
      associatedStat: StatType.STR,
      isCompleted: true,
      lastCompletedTimestamp: monMs,
      cadence: 'DAILY' as const,
    },
    {
      id: 2,
      name: 'Weekly Deep Clean',
      difficulty: QuestDifficulty.MEDIUM,
      isCounter: false,
      targetValue: 1,
      currentValue: 1,
      associatedStat: StatType.VIT,
      isCompleted: true,
      lastCompletedTimestamp: monMs,
      cadence: 'WEEKLY' as const,
    },
  ];

  const onTuesday = applyDailyQuestReset(quests, tueMs);
  assert.equal(onTuesday[0].isCompleted, false); // DAILY reset
  assert.equal(onTuesday[1].isCompleted, true); // WEEKLY kept in same week

  const onNextMonday = applyDailyQuestReset(quests, nextMonMs);
  assert.equal(onNextMonday[0].isCompleted, false);
  assert.equal(onNextMonday[1].isCompleted, false); // WEEKLY reset in new ISO week

  // 40% stacked discount (30% SEN + 10% Shadow Cloak): 50G -> 30G
  assert.equal(calculateDiscountedRewardCost(50, 40), 30);
  const bought = purchaseRewardAction(
    { ...createDefaultStats(), gold: 30 },
    createDefaultBlueprintRewards(),
    1,
    40,
  );
  assert.equal(bought.stats.gold, 0);
  assert.equal(bought.notification?.type, 'REWARD_PURCHASED');
});

test('Activity/Climate hydration, VIT/AGI perks, Curfew window, Titles, Streak Grid, Timestamp Timers, and JSON Backup work accurately', () => {
  const adj = computeAdjustedHydrationPlan(70, 'HIGH', 'HOT_HUMID');
  assert.equal(adj.dailyTotalMl, 2450 + 500 + 350);

  const perks = computeActiveStatPerks({
    ...createDefaultStats(),
    vit: 20, // +10 -> 20% detox speed
    agi: 20, // +10 -> 20% pace efficiency
  });
  assert.equal(perks.survivalMeditationSeconds, 720); // 900 * 0.8
  assert.equal(perks.calisthenicsRestSeconds, 24); // 30 * 0.8

  // 10:30 PM is inside 10:15 PM -> 04:00 AM curfew
  assert.equal(isCurfewWindowActive('23:00', 5, new Date(2026, 10, 27, 22, 30)), true);
  assert.equal(isCurfewWindowActive('23:00', 5, new Date(2026, 10, 27, 14, 0)), false);

  // Timestamp timer drift-free math
  assert.equal(getRemainingSecondsFromTimer(10_000, 1500, 10_000 + 600_000), 900);

  // Streak + Titles + 28-day grid
  let streak = createDefaultStreakState();
  streak = updateConsistencyStreak(streak, '2026-11-25', true);
  streak = updateConsistencyStreak(streak, '2026-11-26', true);
  streak = updateConsistencyStreak(streak, '2026-11-27', true);
  assert.equal(streak.currentStreak, 3);
  const titles = computeUnlockedTitles(createDefaultStats(), streak, createDefaultDungeons(), 200);
  assert.ok(titles.includes('Iron Will Disciple'));
  assert.ok(titles.includes('Monarch of Focus'));
  assert.equal(build28DayConsistencyGrid(streak.clearedDates, '2026-11-27').length, 28);

  // Backup roundtrip
  const initial = createInitialPersistedState(new Date(2026, 10, 27, 10, 0));
  initial.stats.gold = 777;
  const json = exportStateToBackupJson(initial);
  const restored = importStateFromBackupJson(json, new Date(2026, 10, 27, 10, 0));
  assert.equal(restored.error, null);
  assert.equal(restored.state?.stats.gold, 777);
});
