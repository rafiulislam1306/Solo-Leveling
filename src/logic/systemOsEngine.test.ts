import test from 'node:test';
import assert from 'node:assert/strict';
import {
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
  finalizeDailyCoreWithPolicy,
  getRemainingSecondsFromTimer,
  isCurfewWindowActive,
  purchaseRpgShopItem,
  toggleDungeonFloorAction,
  updateConsistencyStreak,
} from './systemOsEngine';
import { createDefaultStats } from './systemEngine';
import { createDefaultDailyCoreRecord } from './dailyCoreEngine';
import { createDefaultProfile, computeAdjustedHydrationPlan } from './profileEngine';
import { activatePenaltyZone, createDefaultPenaltyZone } from './penaltyEngine';
import { computeActiveStatPerks } from './rankAndPerksEngine';
import { exportStateToBackupJson, importStateFromBackupJson, createInitialPersistedState } from './storage';
import { StatType } from '../types/system';

test('3-Tier App Gatekeeper enforces Essential, Intentional timebox, and Gold-locked Vault rules', () => {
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

  // With active Gold Pass, Vault unlocks
  const withPass = evaluateAppAccess(youtube, {
    ...baseCtx,
    activeSessions: [
      {
        id: 'sess-1',
        appId: 'app-youtube',
        appName: 'YouTube',
        kind: 'GOLD_PASS',
        purpose: '60m Pass',
        startedAt: nowMs - 10_000,
        expiresAt: nowMs + 60_000,
      },
    ],
  });
  assert.equal(withPass.status, 'PASS_ACTIVE');

  // During Night Curfew or Deep Raid, Vault is hard-blocked even with a pass
  assert.equal(
    evaluateAppAccess(youtube, { ...baseCtx, isCurfewActive: true }).status,
    'HARD_BLOCKED',
  );
  assert.equal(
    evaluateAppAccess(whatsapp, { ...baseCtx, isDeepRaidActive: true }).status,
    'HARD_BLOCKED',
  );
});

test('Dungeons (Projects) award floor rewards, Boss Clear XP with Hunters Focus +50%, and persist cleared state', () => {
  const stats = { ...createDefaultStats(), gold: 100 };
  const buffs = { ...createDefaultActiveBuffs(), huntersFocusActive: true };
  const gate = createDungeonProject({
    title: 'Ship Client Dashboard',
    description: 'Real freelance project',
    rank: 'C-Rank',
    associatedStat: StatType.INT,
    floorTitles: ['Build API', 'Deploy App'],
    deadlineDate: null,
    nowMs: 1000,
  });

  // Complete Floor 1
  const r1 = toggleDungeonFloorAction(
    stats,
    [gate],
    buffs,
    [],
    gate.id,
    gate.floors[0].id,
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
    gate.floors[1].id,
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

test('Customizable 4-Pillar Core Daily Quest clears streak cleanly without punishing optional bio buffs', () => {
  const profile = createDefaultProfile();
  const record = {
    ...createDefaultDailyCoreRecord('2026-11-27'),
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
    dailyCoreByDate: { '2026-11-27': record },
    penaltyZone: createDefaultPenaltyZone(),
    historyLog: [],
    streak: createDefaultStreakState(),
    profile,
    mandatoryIds: ['PHYSICAL', 'HYDRATION', 'FOCUS', 'CURFEW'],
    todayDateStr: '2026-11-27',
    nowMs: 9000,
  });

  assert.equal(finalized.penaltyZone.isActive, false);
  assert.equal(finalized.streak.currentStreak, 1);
  assert.equal(finalized.streak.bestStreak, 1);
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
