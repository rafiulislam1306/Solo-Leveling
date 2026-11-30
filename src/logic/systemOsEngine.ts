import {
  ActiveAppSession,
  ActiveBuffsInventory,
  ActiveTimersState,
  CharacterStats,
  CoachingMode,
  CorePillarId,
  DailyCoreRecord,
  DungeonProject,
  HunterProfile,
  HunterTierRank,
  IbadahRecord,
  ManagedApp,
  PRAYER_NAMES,
  PenaltyZoneState,
  PrayerName,
  RpgShopItemId,
  StatType,
  StreakState,
  SystemHistoryEvent,
  SystemNotification,
  UserSettings,
} from '../types/system';
import { computeAdjustedHydrationPlan, parseTimeToMinutes } from './profileEngine';
import { awardCustomRewards } from './systemEngine';
import { appendHistoryEvent, activatePenaltyZone, PENALTY_CONSTANTS } from './penaltyEngine';
import { isPreviousCalendarDay } from './dailyCoreEngine';

export const DEFAULT_MANDATORY_CORE_IDS: CorePillarId[] = [
  'PHYSICAL',
  'HYDRATION',
  'FOCUS',
  'CURFEW',
];

export interface CorePillarMeta {
  id: CorePillarId;
  shortName: string;
  label: string;
  description: string;
  stat: StatType;
  isDefaultMandatory: boolean;
}

export const CORE_PILLAR_META: readonly CorePillarMeta[] = [
  {
    id: 'PHYSICAL',
    shortName: 'Training',
    label: 'Physical Training',
    description: 'Complete Daily Calisthenics (P1) or Step Baseline (P2)',
    stat: StatType.STR,
    isDefaultMandatory: true,
  },
  {
    id: 'HYDRATION',
    shortName: 'Hydration',
    label: 'Hydration Protocol',
    description: 'Complete Morning 20% + Salt or hit full daily water target',
    stat: StatType.VIT,
    isDefaultMandatory: true,
  },
  {
    id: 'FOCUS',
    shortName: 'Deep Raid',
    label: 'Deep Focus Raid',
    description: 'Complete at least one distraction-free Deep Raid block',
    stat: StatType.INT,
    isDefaultMandatory: true,
  },
  {
    id: 'CURFEW',
    shortName: 'Curfew',
    label: 'Night Shutdown Curfew',
    description: 'Verify evening curfew & sleep discipline',
    stat: StatType.SEN,
    isDefaultMandatory: true,
  },
  {
    id: 'SUNLIGHT',
    shortName: 'Sunlight',
    label: 'Morning Sunlight Buff',
    description: 'Direct outdoor morning light (10–30m)',
    stat: StatType.VIT,
    isDefaultMandatory: false,
  },
  {
    id: 'CAFFEINE',
    shortName: 'Caffeine',
    label: '90-Min Caffeine Buffer',
    description: 'Delay first caffeine 90 minutes after wake-up',
    stat: StatType.SEN,
    isDefaultMandatory: false,
  },
  {
    id: 'WARM_LIGHT',
    shortName: 'Warm Light',
    label: 'Evening Warm Light',
    description: 'Shift to warm amber lighting 90m before bed',
    stat: StatType.VIT,
    isDefaultMandatory: false,
  },
  {
    id: 'MORNING_BOOT',
    shortName: 'Morning Boot',
    label: 'Morning Boot Shield',
    description: 'Screen-free morning sanctuary after wake-up',
    stat: StatType.SEN,
    isDefaultMandatory: false,
  },
] as const;

export function createDefaultUserSettings(): UserSettings {
  return {
    audioEnabled: true,
    hapticsEnabled: true,
    mandatoryCoreIds: [...DEFAULT_MANDATORY_CORE_IDS],
    background: {
      notificationsEnabled: false,
      prayerAlertsEnabled: true,
      timerAlertsEnabled: true,
      sessionExpiryAlertsEnabled: true,
      curfewAlertsEnabled: true,
      wakeLockDuringRaid: true,
      appBadgeEnabled: true,
    },
    coachingMode: 'ADAPTIVE_COACH',
    ibadahEnabled: false,
  };
}

export function createDefaultActiveBuffs(): ActiveBuffsInventory {
  return {
    ironWillCharges: 0,
    goldRushActive: false,
    huntersFocusActive: false,
    shadowCloakUntil: null,
  };
}

export function createDefaultStreakState(): StreakState {
  return {
    currentStreak: 0,
    bestStreak: 0,
    clearedDates: [],
  };
}

export function createDefaultActiveTimers(): ActiveTimersState {
  return {
    deepRaid: null,
    sunlight: null,
    meditation: null,
  };
}

export function createDefaultManagedApps(): ManagedApp[] {
  return [
    // Tier 1: Essential Core (Instant 1-Tap)
    { id: 'app-phone', name: 'Phone', category: 'Utility', tier: 'ESSENTIAL' },
    { id: 'app-messages', name: 'Messages', category: 'Utility', tier: 'ESSENTIAL' },
    { id: 'app-camera', name: 'Camera', category: 'Utility', tier: 'ESSENTIAL' },
    { id: 'app-maps', name: 'Maps', category: 'Navigation', tier: 'ESSENTIAL' },
    { id: 'app-banking', name: 'Banking', category: 'Finance', tier: 'ESSENTIAL' },
    { id: 'app-notes', name: 'Notes', category: 'Utility', tier: 'ESSENTIAL' },

    // Tier 2: Intentional Work & Comms (2-Sec Purpose + Timebox, 0 Gold)
    { id: 'app-whatsapp', name: 'WhatsApp', category: 'Comms', tier: 'INTENTIONAL' },
    { id: 'app-gmail', name: 'Gmail', category: 'Work', tier: 'INTENTIONAL' },
    { id: 'app-browser', name: 'Browser', category: 'Lookup', tier: 'INTENTIONAL' },
    { id: 'app-docs', name: 'Workspace Docs', category: 'Projects', tier: 'INTENTIONAL' },

    // Tier 3: Dopamine Vault (Hidden & Gold-Gated)
    {
      id: 'app-youtube',
      name: 'YouTube',
      category: 'Streaming',
      tier: 'VAULT',
      passCostGold: 30,
      passDurationMinutes: 60,
    },
    {
      id: 'app-instagram',
      name: 'Instagram',
      category: 'Social',
      tier: 'VAULT',
      passCostGold: 40,
      passDurationMinutes: 30,
    },
    {
      id: 'app-facebook',
      name: 'Facebook',
      category: 'Social',
      tier: 'VAULT',
      passCostGold: 40,
      passDurationMinutes: 30,
    },
    {
      id: 'app-games',
      name: 'Mobile Games',
      category: 'Gaming',
      tier: 'VAULT',
      passCostGold: 50,
      passDurationMinutes: 60,
    },
    {
      id: 'app-netflix',
      name: 'Netflix',
      category: 'Streaming',
      tier: 'VAULT',
      passCostGold: 30,
      passDurationMinutes: 60,
    },
  ];
}

export function createDefaultDungeons(nowMs: number = Date.now()): DungeonProject[] {
  return [
    {
      id: 'gate-starter-1',
      title: 'Reddit Posting Service — First Clients',
      description:
        'Your 30-day focused freelance mission: find prospects, pitch your Reddit posting service in your 6–9 AM window, and close paying clients.',
      rank: 'C-Rank',
      associatedStat: StatType.INT,
      floors: [
        { id: 'fl-1', title: 'Write 1 clear Reddit posting offer & pricing message', completed: false },
        { id: 'fl-2', title: 'Build a list of 20 SaaS / agency prospects to contact', completed: false },
        { id: 'fl-3', title: 'Send 5 personalized outreach messages before 9 AM', completed: false },
        { id: 'fl-4', title: 'Follow up with replies & close first paid order', completed: false },
      ],
      deadlineDate: null,
      focusedMinutesTotal: 0,
      isCleared: false,
      clearedAt: null,
      createdAt: nowMs,
      isPinned: true,
    },
  ];
}

export interface RpgShopItemDefinition {
  id: RpgShopItemId;
  category: 'CONSUMABLES' | 'SPECIAL';
  name: string;
  subtitle: string;
  goldCost: number;
  minLevel: number;
  badgeText: string;
}

export const RPG_SHOP_CATALOG: readonly RpgShopItemDefinition[] = [
  {
    id: 'iron_will',
    category: 'SPECIAL',
    name: 'Iron Will',
    subtitle: 'Saves your streak & absorbs Penalty Zone once from a missed day',
    goldCost: 120,
    minLevel: 1,
    badgeText: 'Streak Guard',
  },
  {
    id: 'gold_rush',
    category: 'CONSUMABLES',
    name: 'Gold Rush Elixir',
    subtitle: 'Doubles (2x) Focus Gold minted on your next completed Deep Raid',
    goldCost: 45,
    minLevel: 1,
    badgeText: '2x Raid Gold',
  },
  {
    id: 'hunters_focus',
    category: 'CONSUMABLES',
    name: "Hunter's Focus Scroll",
    subtitle: 'Grants +50% Bonus XP when you clear your next Dungeon Gate',
    goldCost: 60,
    minLevel: 1,
    badgeText: '+50% Boss XP',
  },
  {
    id: 'shadow_cloak',
    category: 'SPECIAL',
    name: 'Shadow Cloak',
    subtitle: 'Activates 24h Shadow Shield (-10% extra Store Tax & Focus Aura)',
    goldCost: 150,
    minLevel: 2,
    badgeText: '24h Aura',
  },
] as const;

export interface HunterTitleDefinition {
  id: string;
  title: string;
  requirementLabel: string;
  checkUnlocked: (ctx: {
    level: number;
    streak: StreakState;
    clearedDungeons: number;
    totalFocusMinutes: number;
  }) => boolean;
}

export const HUNTER_TITLES_CATALOG: readonly HunterTitleDefinition[] = [
  {
    id: 'awakened',
    title: 'The One Who Survived',
    requirementLabel: 'Default Hunter Title (Level 1)',
    checkUnlocked: () => true,
  },
  {
    id: 'wolf-slayer',
    title: 'Wolf Slayer',
    requirementLabel: 'Reach Level 3 or clear 1 Dungeon Gate',
    checkUnlocked: (ctx) => ctx.level >= 3 || ctx.clearedDungeons >= 1,
  },
  {
    id: 'iron-discipline',
    title: 'Iron Will Disciple',
    requirementLabel: 'Achieve a 3-day Consistency Streak',
    checkUnlocked: (ctx) => ctx.streak.bestStreak >= 3,
  },
  {
    id: 'dungeon-conqueror',
    title: 'Dungeon Conqueror',
    requirementLabel: 'Clear 3 Real-Life Project Gates',
    checkUnlocked: (ctx) => ctx.clearedDungeons >= 3,
  },
  {
    id: 'deep-raider',
    title: 'Monarch of Focus',
    requirementLabel: 'Accumulate 180+ minutes in Deep Raids',
    checkUnlocked: (ctx) => ctx.totalFocusMinutes >= 180,
  },
  {
    id: 'shadow-monarch',
    title: 'Shadow Monarch',
    requirementLabel: 'Reach Level 10 & 7-day Best Streak',
    checkUnlocked: (ctx) => ctx.level >= 10 && ctx.streak.bestStreak >= 7,
  },
] as const;

export function computeUnlockedTitles(
  stats: CharacterStats,
  streak: StreakState,
  dungeons: DungeonProject[],
  totalFocusMinutes: number,
  existingUnlocked: string[] = [],
): string[] {
  const clearedDungeons = dungeons.filter((d) => d.isCleared).length;
  const set = new Set<string>(existingUnlocked);
  for (const def of HUNTER_TITLES_CATALOG) {
    if (
      def.checkUnlocked({
        level: stats.level,
        streak,
        clearedDungeons,
        totalFocusMinutes,
      })
    ) {
      set.add(def.title);
    }
  }
  return Array.from(set);
}

export const DUNGEON_RANK_REWARDS: Record<
  HunterTierRank,
  { xp: number; gold: number; statIncrease: number; floorXp: number; floorGold: number }
> = {
  'E-Rank': { xp: 60, gold: 40, statIncrease: 1, floorXp: 15, floorGold: 10 },
  'D-Rank': { xp: 100, gold: 65, statIncrease: 2, floorXp: 20, floorGold: 12 },
  'C-Rank': { xp: 160, gold: 95, statIncrease: 2, floorXp: 25, floorGold: 15 },
  'B-Rank': { xp: 240, gold: 140, statIncrease: 3, floorXp: 35, floorGold: 20 },
  'A-Rank': { xp: 360, gold: 200, statIncrease: 4, floorXp: 45, floorGold: 25 },
  'S-Rank': { xp: 520, gold: 300, statIncrease: 5, floorXp: 60, floorGold: 35 },
};

export function createDungeonProject(params: {
  title: string;
  description: string;
  rank: HunterTierRank;
  associatedStat: StatType;
  floorTitles: string[];
  deadlineDate: string | null;
  nowMs?: number;
}): DungeonProject {
  const nowMs = params.nowMs ?? Date.now();
  const cleanFloors = params.floorTitles
    .map((f) => f.trim())
    .filter((f) => f.length > 0);
  const finalFloors =
    cleanFloors.length > 0 ? cleanFloors : ['Complete core objective & ship'];

  return {
    id: `gate-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.title.trim(),
    description: params.description.trim(),
    rank: params.rank,
    associatedStat: params.associatedStat,
    floors: finalFloors.map((t, idx) => ({
      id: `fl-${nowMs}-${idx}`,
      title: t,
      completed: false,
    })),
    deadlineDate: params.deadlineDate,
    focusedMinutesTotal: 0,
    isCleared: false,
    clearedAt: null,
    createdAt: nowMs,
    isPinned: false,
  };
}

export function addFloorToDungeon(
  dungeons: DungeonProject[],
  dungeonId: string,
  floorTitle: string,
  nowMs: number = Date.now(),
): DungeonProject[] {
  const cleanTitle = floorTitle.trim();
  if (!cleanTitle) return dungeons;
  return dungeons.map((d) => {
    if (d.id !== dungeonId || d.isCleared) return d;
    return {
      ...d,
      floors: [
        ...d.floors,
        {
          id: `fl-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          completed: false,
        },
      ],
    };
  });
}

export function updateDungeonProject(
  dungeons: DungeonProject[],
  dungeonId: string,
  patch: {
    title: string;
    description: string;
    rank: HunterTierRank;
    associatedStat: StatType;
    deadlineDate: string | null;
  },
): DungeonProject[] {
  const cleanTitle = patch.title.trim();
  if (!cleanTitle) return dungeons;
  return dungeons.map((d) =>
    d.id === dungeonId
      ? {
          ...d,
          title: cleanTitle,
          description: patch.description.trim(),
          rank: patch.rank,
          associatedStat: patch.associatedStat,
          deadlineDate: patch.deadlineDate,
        }
      : d,
  );
}

export function updateDungeonFloor(
  dungeons: DungeonProject[],
  dungeonId: string,
  floorId: string,
  newTitle: string,
): DungeonProject[] {
  const cleanTitle = newTitle.trim();
  if (!cleanTitle) return dungeons;
  return dungeons.map((d) => {
    if (d.id !== dungeonId) return d;
    return {
      ...d,
      floors: d.floors.map((f) => (f.id === floorId ? { ...f, title: cleanTitle } : f)),
    };
  });
}

export function deleteDungeonFloor(
  dungeons: DungeonProject[],
  dungeonId: string,
  floorId: string,
): DungeonProject[] {
  return dungeons.map((d) => {
    if (d.id !== dungeonId || d.isCleared) return d;
    if (d.floors.length <= 1) return d;
    return {
      ...d,
      floors: d.floors.filter((f) => f.id !== floorId),
    };
  });
}

export function reopenDungeonProject(
  dungeons: DungeonProject[],
  dungeonId: string,
): DungeonProject[] {
  return dungeons.map((d) => {
    if (d.id !== dungeonId || !d.isCleared) return d;
    return {
      ...d,
      isCleared: false,
      clearedAt: null,
    };
  });
}

export function toggleDungeonFloorAction(
  stats: CharacterStats,
  dungeons: DungeonProject[],
  rpgBuffs: ActiveBuffsInventory,
  historyLog: SystemHistoryEvent[],
  dungeonId: string,
  floorId: string,
  todayDateStr: string,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  dungeons: DungeonProject[];
  rpgBuffs: ActiveBuffsInventory;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
} {
  const target = dungeons.find((d) => d.id === dungeonId);
  if (!target || target.isCleared) {
    return { stats, dungeons, rpgBuffs, historyLog, notification: null };
  }

  const targetFloor = target.floors.find((f) => f.id === floorId);
  if (!targetFloor) {
    return { stats, dungeons, rpgBuffs, historyLog, notification: null };
  }

  const willCompleteFloor = !targetFloor.completed;
  const updatedFloors = target.floors.map((f) =>
    f.id === floorId ? { ...f, completed: willCompleteFloor } : f,
  );

  const allFloorsDone = updatedFloors.every((f) => f.completed);
  const scheme = DUNGEON_RANK_REWARDS[target.rank];

  let nextStats = stats;
  let nextBuffs = rpgBuffs;
  let nextHistory = historyLog;
  let notification: SystemNotification | null = null;

  if (allFloorsDone) {
    const focusBoost = rpgBuffs.huntersFocusActive ? 1.5 : 1;
    const bossXp = Math.round(scheme.xp * focusBoost);
    const bossGold = scheme.gold;
    const reward = awardCustomRewards(stats, {
      xpReward: bossXp,
      goldReward: bossGold,
      statIncrease: scheme.statIncrease,
      stat: target.associatedStat,
      questName: `[${target.rank} GATE CLEARED] ${target.title}`,
    });
    nextStats = reward.stats;
    if (rpgBuffs.huntersFocusActive) {
      nextBuffs = { ...rpgBuffs, huntersFocusActive: false };
    }
    nextHistory = appendHistoryEvent(historyLog, {
      timestamp: nowMs,
      date: todayDateStr,
      category: 'DUNGEON',
      severity: 'SUCCESS',
      message: `[GATE CLEARED: ${target.rank} "${target.title}" conquered! Earned +${bossXp} XP & +${bossGold} G.]`,
    });
    notification =
      reward.notification.type === 'LEVEL_UP'
        ? reward.notification
        : {
            type: 'DUNGEON_CLEARED',
            dungeonTitle: target.title,
            rank: target.rank,
            xp: bossXp,
            gold: bossGold,
          };
  } else if (willCompleteFloor) {
    const reward = awardCustomRewards(stats, {
      xpReward: scheme.floorXp,
      goldReward: scheme.floorGold,
      statIncrease: 1,
      stat: target.associatedStat,
      questName: `[Floor Cleared] ${targetFloor.title}`,
    });
    nextStats = reward.stats;
    notification = reward.notification;
  }

  const nextDungeons = dungeons.map((d) =>
    d.id === dungeonId
      ? {
          ...d,
          floors: updatedFloors,
          isCleared: allFloorsDone,
          clearedAt: allFloorsDone ? nowMs : null,
        }
      : d,
  );

  return {
    stats: nextStats,
    dungeons: nextDungeons,
    rpgBuffs: nextBuffs,
    historyLog: nextHistory,
    notification,
  };
}

export function purchaseRpgShopItem(
  stats: CharacterStats,
  rpgBuffs: ActiveBuffsInventory,
  historyLog: SystemHistoryEvent[],
  itemId: RpgShopItemId,
  todayDateStr: string,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  rpgBuffs: ActiveBuffsInventory;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
  error: string | null;
} {
  const item = RPG_SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) {
    return { stats, rpgBuffs, historyLog, notification: null, error: 'Item not found.' };
  }
  if (stats.isGoldFrozen || stats.gold < 0) {
    return {
      stats,
      rpgBuffs,
      historyLog,
      notification: null,
      error: 'System Shop locked while Ibadah or Gold Debt is active.',
    };
  }
  if (stats.level < item.minLevel) {
    return {
      stats,
      rpgBuffs,
      historyLog,
      notification: null,
      error: `Requires Level ${item.minLevel}.`,
    };
  }
  if (stats.gold < item.goldCost) {
    return {
      stats,
      rpgBuffs,
      historyLog,
      notification: null,
      error: `Requires ${item.goldCost} G.`,
    };
  }

  let nextBuffs = { ...rpgBuffs };
  if (itemId === 'iron_will') {
    nextBuffs.ironWillCharges += 1;
  } else if (itemId === 'gold_rush') {
    if (rpgBuffs.goldRushActive) {
      return {
        stats,
        rpgBuffs,
        historyLog,
        notification: null,
        error: 'Gold Rush is already active for your next Deep Raid.',
      };
    }
    nextBuffs.goldRushActive = true;
  } else if (itemId === 'hunters_focus') {
    if (rpgBuffs.huntersFocusActive) {
      return {
        stats,
        rpgBuffs,
        historyLog,
        notification: null,
        error: "Hunter's Focus is already active for your next Dungeon clear.",
      };
    }
    nextBuffs.huntersFocusActive = true;
  } else if (itemId === 'shadow_cloak') {
    nextBuffs.shadowCloakUntil = nowMs + 24 * 60 * 60 * 1000;
  }

  const nextStats: CharacterStats = {
    ...stats,
    gold: stats.gold - item.goldCost,
  };

  const nextHistory = appendHistoryEvent(historyLog, {
    timestamp: nowMs,
    date: todayDateStr,
    category: 'SHOP',
    severity: 'INFO',
    message: `[SYSTEM SHOP: Acquired "${item.name}" for ${item.goldCost} G.]`,
  });

  return {
    stats: nextStats,
    rpgBuffs: nextBuffs,
    historyLog: nextHistory,
    notification: {
      type: 'ITEM_ACQUIRED',
      itemName: item.name,
      effectSummary: item.subtitle,
    },
    error: null,
  };
}

export function deployIronWillCharge(
  stats: CharacterStats,
  penaltyZone: PenaltyZoneState,
  rpgBuffs: ActiveBuffsInventory,
  historyLog: SystemHistoryEvent[],
  todayDateStr: string,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  penaltyZone: PenaltyZoneState;
  rpgBuffs: ActiveBuffsInventory;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
} {
  if (!penaltyZone.isActive || rpgBuffs.ironWillCharges <= 0) {
    return { stats, penaltyZone, rpgBuffs, historyLog, notification: null };
  }

  const goldRefunded = penaltyZone.goldPenaltyApplied;
  const senRestored = penaltyZone.decayedSen;

  const nextStats: CharacterStats = {
    ...stats,
    gold: stats.gold + goldRefunded,
    sen: stats.sen + senRestored,
  };

  const nextPenalty: PenaltyZoneState = {
    ...penaltyZone,
    isActive: false,
    extendedLockoutLifted: true,
    survivalQuestCompleted: true,
  };

  const nextBuffs: ActiveBuffsInventory = {
    ...rpgBuffs,
    ironWillCharges: rpgBuffs.ironWillCharges - 1,
  };

  const nextHistory = appendHistoryEvent(historyLog, {
    timestamp: nowMs,
    date: todayDateStr,
    category: 'PENALTY',
    severity: 'SUCCESS',
    message: `[IRON WILL ACTIVATED: Penalty Zone absorbed! Refunded +${goldRefunded} G, restored +${senRestored} SEN, streak preserved.]`,
  });

  return {
    stats: nextStats,
    penaltyZone: nextPenalty,
    rpgBuffs: nextBuffs,
    historyLog: nextHistory,
    notification: {
      type: 'VIT_SHIELD_DEPLOYED',
      goldRefunded,
      senRestored,
      remainingShields: nextBuffs.ironWillCharges,
    },
  };
}

// --- Core Pillar & Consistency Streak Logic ---

export function isCorePillarComplete(
  pillarId: CorePillarId,
  record: DailyCoreRecord,
  profile: HunterProfile,
): boolean {
  const hydration = computeAdjustedHydrationPlan(
    profile.weightKg,
    profile.activityLevel,
    profile.climate,
  );
  switch (pillarId) {
    case 'PHYSICAL':
      return record.p1Completed || record.p2Completed;
    case 'HYDRATION':
      return record.c2Completed || record.c2WaterMl >= hydration.dailyTotalMl;
    case 'FOCUS':
      return record.f1Completed;
    case 'CURFEW':
      return record.r3Completed || record.r2Completed;
    case 'SUNLIGHT':
      return record.c1Completed;
    case 'CAFFEINE':
      return record.c3Completed;
    case 'WARM_LIGHT':
      return record.r1Completed;
    case 'MORNING_BOOT':
      return record.f2Completed;
  }
}

export function countMandatoryCoreProgress(
  record: DailyCoreRecord,
  profile: HunterProfile,
  mandatoryIds: CorePillarId[],
): { done: number; total: number; missingIds: CorePillarId[] } {
  const safeIds = mandatoryIds.length > 0 ? mandatoryIds : DEFAULT_MANDATORY_CORE_IDS;
  const missingIds = safeIds.filter((id) => !isCorePillarComplete(id, record, profile));
  return {
    done: safeIds.length - missingIds.length,
    total: safeIds.length,
    missingIds,
  };
}

export function updateConsistencyStreak(
  streak: StreakState,
  dateStr: string,
  cleared: boolean,
): StreakState {
  if (!cleared) {
    return {
      ...streak,
      currentStreak: 0,
    };
  }
  if (streak.clearedDates.includes(dateStr)) {
    return streak;
  }
  const nextDates = [...streak.clearedDates, dateStr].sort().slice(-90);
  const prevDate = streak.clearedDates.length > 0 ? streak.clearedDates[streak.clearedDates.length - 1] : null;
  const consecutive = prevDate !== null && isPreviousCalendarDay(prevDate, dateStr);
  const nextCurrent = consecutive ? streak.currentStreak + 1 : 1;
  return {
    currentStreak: nextCurrent,
    bestStreak: Math.max(streak.bestStreak, nextCurrent),
    clearedDates: nextDates,
  };
}

export function finalizeDailyCoreWithPolicy(params: {
  stats: CharacterStats;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  streak: StreakState;
  profile: HunterProfile;
  mandatoryIds: CorePillarId[];
  todayDateStr: string;
  nowMs?: number;
  coachingMode?: CoachingMode;
}): {
  stats: CharacterStats;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  streak: StreakState;
  notification: SystemNotification | null;
} {
  const nowMs = params.nowMs ?? Date.now();
  const record = params.dailyCoreByDate[params.todayDateStr];
  if (!record || record.evaluated) {
    return {
      stats: params.stats,
      dailyCoreByDate: params.dailyCoreByDate,
      penaltyZone: params.penaltyZone,
      historyLog: params.historyLog,
      streak: params.streak,
      notification: null,
    };
  }

  const progress = countMandatoryCoreProgress(record, params.profile, params.mandatoryIds);
  const nextByDate: Record<string, DailyCoreRecord> = {
    ...params.dailyCoreByDate,
    [params.todayDateStr]: { ...record, evaluated: true },
  };

  if (progress.missingIds.length === 0) {
    const nextStreak = updateConsistencyStreak(params.streak, params.todayDateStr, true);
    const bonusXp = 50;
    const bonusGold = 25;
    const bonusReward = awardCustomRewards(params.stats, {
      xpReward: bonusXp,
      goldReward: bonusGold,
      statIncrease: 1,
      stat: StatType.SEN,
      questName: `Daily Core Cleared · Day ${nextStreak.currentStreak} Streak`,
    });
    const nextHistory = appendHistoryEvent(params.historyLog, {
      timestamp: nowMs,
      date: params.todayDateStr,
      category: 'QUEST',
      severity: 'SUCCESS',
      message: `[DAILY QUEST CLEARED: ${progress.done}/${progress.total} Core Pillars secured on ${params.todayDateStr}. Streak: Day ${nextStreak.currentStreak} (+${bonusXp} XP, +${bonusGold} G, +1 SEN).]`,
    });
    return {
      stats: bonusReward.stats,
      dailyCoreByDate: nextByDate,
      penaltyZone: params.penaltyZone,
      historyLog: nextHistory,
      streak: nextStreak,
      notification: bonusReward.notification,
    };
  }

  if (params.coachingMode === 'ADAPTIVE_COACH') {
    const nextHistory = appendHistoryEvent(params.historyLog, {
      timestamp: nowMs,
      date: params.todayDateStr,
      category: 'OS',
      severity: 'INFO',
      message: `[ADAPTIVE COACH: ${progress.done}/${progress.total} core items logged on ${params.todayDateStr}. Fresh slate tomorrow — zero debt.]`,
    });
    return {
      stats: params.stats,
      dailyCoreByDate: nextByDate,
      penaltyZone: params.penaltyZone,
      historyLog: nextHistory,
      streak: params.streak,
      notification: null,
    };
  }

  const activated = activatePenaltyZone(params.stats, params.historyLog, {
    sourceDate: params.todayDateStr,
    activeDate: params.todayDateStr,
    failedCount: progress.missingIds.length,
    nowMs,
  });

  return {
    stats: activated.stats,
    dailyCoreByDate: nextByDate,
    penaltyZone: activated.penaltyZone,
    historyLog: activated.historyLog,
    streak: updateConsistencyStreak(params.streak, params.todayDateStr, false),
    notification: activated.notification,
  };
}

export function evaluatePastDailyCoreDaysWithPolicy(params: {
  stats: CharacterStats;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  streak: StreakState;
  profile: HunterProfile;
  mandatoryIds: CorePillarId[];
  todayDateStr: string;
  nowMs?: number;
  coachingMode?: CoachingMode;
}): {
  stats: CharacterStats;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  streak: StreakState;
  notification: SystemNotification | null;
} {
  const nowMs = params.nowMs ?? Date.now();
  let nextStats = params.stats;
  let nextPenalty = params.penaltyZone;
  let nextHistory = params.historyLog;
  let nextStreak = params.streak;
  let notification: SystemNotification | null = null;
  const nextByDate: Record<string, DailyCoreRecord> = { ...params.dailyCoreByDate };

  const pastDates = Object.keys(nextByDate)
    .filter((d) => d < params.todayDateStr)
    .sort();

  for (const dateStr of pastDates) {
    const rec = nextByDate[dateStr];
    if (!rec || rec.evaluated) continue;

    const progress = countMandatoryCoreProgress(rec, params.profile, params.mandatoryIds);
    nextByDate[dateStr] = { ...rec, evaluated: true };

    if (progress.missingIds.length === 0) {
      nextStreak = updateConsistencyStreak(nextStreak, dateStr, true);
      nextHistory = appendHistoryEvent(nextHistory, {
        timestamp: nowMs,
        date: dateStr,
        category: 'QUEST',
        severity: 'SUCCESS',
        message: `[MIDNIGHT ROLLOVER CLEARED: ${progress.done}/${progress.total} Mandatory Core secured on ${dateStr}. Streak: Day ${nextStreak.currentStreak}.]`,
      });
    } else if (params.coachingMode === 'ADAPTIVE_COACH') {
      nextHistory = appendHistoryEvent(nextHistory, {
        timestamp: nowMs,
        date: dateStr,
        category: 'OS',
        severity: 'INFO',
        message: `[ADAPTIVE COACH ROLLOVER: ${dateStr} closed calmly without Penalty Zone debt. Ready for a fresh start today.]`,
      });
    } else {
      const activated = activatePenaltyZone(nextStats, nextHistory, {
        sourceDate: dateStr,
        activeDate: params.todayDateStr,
        failedCount: progress.missingIds.length,
        nowMs,
      });
      nextStats = activated.stats;
      nextPenalty = activated.penaltyZone;
      nextHistory = activated.historyLog;
      nextStreak = updateConsistencyStreak(nextStreak, dateStr, false);
      notification = activated.notification;
    }
  }

  return {
    stats: nextStats,
    dailyCoreByDate: nextByDate,
    penaltyZone: nextPenalty,
    historyLog: nextHistory,
    streak: nextStreak,
    notification,
  };
}

export function build28DayConsistencyGrid(
  clearedDates: string[],
  todayDateStr: string,
): { date: string; cleared: boolean; isToday: boolean }[] {
  const clearedSet = new Set(clearedDates);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayDateStr);
  const baseDate = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date();
  const cells: { date: string; cleared: boolean; isToday: boolean }[] = [];
  for (let offset = 27; offset >= 0; offset -= 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${day}`;
    cells.push({
      date: iso,
      cleared: clearedSet.has(iso),
      isToday: iso === todayDateStr,
    });
  }
  return cells;
}

// --- 3-Tier OS App Gatekeeper Logic ---

export function isCurfewWindowActive(
  bedtime24: string,
  sleepHours: number,
  now: Date = new Date(),
): boolean {
  const bedtimeMin = parseTimeToMinutes(bedtime24);
  const curfewStart = ((bedtimeMin - 45) % 1440 + 1440) % 1440;
  const wakeMin = (bedtimeMin + Math.round(sleepHours * 60)) % 1440;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (curfewStart < wakeMin) {
    return nowMin >= curfewStart && nowMin < wakeMin;
  }
  // Wraps across midnight (e.g. 22:15 -> 04:00)
  return nowMin >= curfewStart || nowMin < wakeMin;
}

export function isMorningBootWindowActive(
  bedtime24: string,
  sleepHours: number,
  morningBootHours: number,
  f2Completed: boolean,
  now: Date = new Date(),
): boolean {
  if (f2Completed) return false;
  const bedtimeMin = parseTimeToMinutes(bedtime24);
  const wakeMin = (bedtimeMin + Math.round(sleepHours * 60)) % 1440;
  const bootEnd = (wakeMin + Math.round(morningBootHours * 60)) % 1440;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (wakeMin < bootEnd) {
    return nowMin >= wakeMin && nowMin < bootEnd;
  }
  return nowMin >= wakeMin || nowMin < bootEnd;
}

export interface AppAccessDecision {
  status: 'OPEN' | 'NEEDS_PURPOSE' | 'PASS_ACTIVE' | 'LOCKED_VAULT' | 'HARD_BLOCKED';
  reason: string;
  activeSession: ActiveAppSession | null;
}

export function evaluateAppAccess(
  app: ManagedApp,
  ctx: {
    activeSessions: ActiveAppSession[];
    isDeepRaidActive: boolean;
    isMorningBootActive: boolean;
    isCurfewActive: boolean;
    isGoldFrozen: boolean;
    inGoldDebt: boolean;
    nowMs: number;
  },
): AppAccessDecision {
  if (app.tier === 'ESSENTIAL') {
    return {
      status: 'OPEN',
      reason: 'Tier 1 Essential tool — instant distraction-free access.',
      activeSession: null,
    };
  }

  const liveSession =
    ctx.activeSessions.find((s) => {
      if (s.expiresAt <= ctx.nowMs) return false;
      if (s.appId === app.id) return true;
      return app.tier === 'VAULT' && s.appId === 'ALL_VAULT';
    }) ?? null;

  if (app.tier === 'INTENTIONAL') {
    if (ctx.isDeepRaidActive) {
      return {
        status: 'HARD_BLOCKED',
        reason: 'Deep Raid Focus Lock is active. Finish or bail out first.',
        activeSession: null,
      };
    }
    if (liveSession) {
      return {
        status: 'PASS_ACTIVE',
        reason: `Intentional timebox active: ${liveSession.purpose}`,
        activeSession: liveSession,
      };
    }
    return {
      status: 'NEEDS_PURPOSE',
      reason: 'Tier 2 Intentional access — set a 2-second purpose & timebox (0 G).',
      activeSession: null,
    };
  }

  // Tier 3: Dopamine Vault
  if (ctx.isDeepRaidActive) {
    return {
      status: 'HARD_BLOCKED',
      reason: 'Blocked during Deep Raid Focus Lock.',
      activeSession: null,
    };
  }
  if (ctx.isMorningBootActive) {
    return {
      status: 'HARD_BLOCKED',
      reason: 'Blocked during Morning Boot Sanctuary.',
      activeSession: null,
    };
  }
  if (ctx.isCurfewActive) {
    return {
      status: 'HARD_BLOCKED',
      reason: 'Night Shutdown Curfew active — Vault sealed until wake-up.',
      activeSession: null,
    };
  }
  if (ctx.isGoldFrozen) {
    return {
      status: 'HARD_BLOCKED',
      reason: 'Vault frozen by Ibadah Qada Debt. Log make-up prayers in Layer 0.',
      activeSession: null,
    };
  }
  if (ctx.inGoldDebt) {
    return {
      status: 'HARD_BLOCKED',
      reason: 'Vault frozen by Sanction P1 Gold Debt.',
      activeSession: null,
    };
  }
  if (liveSession) {
    return {
      status: 'PASS_ACTIVE',
      reason: `Gold Access Pass active.`,
      activeSession: liveSession,
    };
  }

  return {
    status: 'LOCKED_VAULT',
    reason: `Locked in Dopamine Vault. Unlock a timed pass in System Shop (${app.passCostGold ?? 40} G).`,
    activeSession: null,
  };
}

// --- Next Prayer Live Helper ---

function parse12HourToMinutes(label: string): number | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label.trim());
  if (!match) return null;
  let hrs = Number(match[1]) % 12;
  const mins = Number(match[2]);
  if (match[3].toUpperCase() === 'PM') hrs += 12;
  return hrs * 60 + mins;
}

export function getNextPrayerInfo(
  prayerTimes: Record<PrayerName, string>,
  ibadahToday: IbadahRecord,
  now: Date = new Date(),
): {
  nextPrayer: PrayerName;
  timeLabel: string;
  minutesUntil: number;
  allCompletedToday: boolean;
  isCurrentPrayerLogged: boolean;
} {
  const completedMap: Record<PrayerName, boolean> = {
    Fajr: ibadahToday.fajrCompleted,
    Dhuhr: ibadahToday.dhuhrCompleted,
    Asr: ibadahToday.asrCompleted,
    Maghrib: ibadahToday.maghribCompleted,
    Isha: ibadahToday.ishaCompleted,
  };

  const allCompletedToday = PRAYER_NAMES.every((p) => completedMap[p]);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const prayer of PRAYER_NAMES) {
    const mins = parse12HourToMinutes(prayerTimes[prayer] ?? '');
    if (mins !== null && mins >= nowMinutes) {
      return {
        nextPrayer: prayer,
        timeLabel: prayerTimes[prayer],
        minutesUntil: mins - nowMinutes,
        allCompletedToday,
        isCurrentPrayerLogged: completedMap[prayer],
      };
    }
  }

  // After Isha -> next prayer is tomorrow's Fajr
  const fajrMins = parse12HourToMinutes(prayerTimes.Fajr ?? '') ?? 300;
  return {
    nextPrayer: 'Fajr',
    timeLabel: prayerTimes.Fajr ?? '05:00 AM',
    minutesUntil: 1440 - nowMinutes + fajrMins,
    allCompletedToday,
    isCurrentPrayerLogged: completedMap.Fajr,
  };
}

// --- Timestamp Timer Utility (Zero Drift Across Refresh/Tab Sleep) ---

export function getRemainingSecondsFromTimer(
  startedAt: number,
  durationSeconds: number,
  nowMs: number = Date.now(),
): number {
  const elapsedSec = Math.max(0, Math.floor((nowMs - startedAt) / 1000));
  return Math.max(0, Math.round(durationSeconds) - elapsedSec);
}

export function formatCountdownMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export { PENALTY_CONSTANTS };
