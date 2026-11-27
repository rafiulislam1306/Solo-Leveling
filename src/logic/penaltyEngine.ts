import {
  CharacterStats,
  DailyCoreRecord,
  PenaltyZoneState,
  StatType,
  SurvivalOption,
  SystemHistoryEvent,
  SystemNotification,
} from '../types/system';
import { countCompletedCoreQuests } from './dailyCoreEngine';

export const PENALTY_CONSTANTS = {
  TOTAL_CORE_QUESTS: 10,
  GOLD_PENALTY: 50, // Sanction P1: -50 Gold (can drop below 0 -> Gold Debt)
  SURVIVAL_GOLD_WIPE: 30, // Sanction P3 payout: wipes 30 Gold of debt
  SEN_DECAY: 1, // Restored upon clearing Survival Quest
  SURVIVAL_SQUATS_TARGET: 100, // Option A: 100 bodyweight squats
  SURVIVAL_MEDITATION_MINUTES: 15, // Option B: 15 minutes deep breathing/meditation
  SURVIVAL_MEDITATION_SECONDS: 15 * 60,
  SURVIVAL_DEADLINE_HOUR: 12, // 12:00 PM (Noon)
  MAX_HISTORY_EVENTS: 100,
} as const;

export function createDefaultPenaltyZone(): PenaltyZoneState {
  return {
    isActive: false,
    triggeredForDate: null,
    sourceFailedDate: null,
    failedQuestCount: 0,
    goldPenaltyApplied: 0,
    decayedSen: 0,
    extendedLockoutLifted: false,
    survivalQuestCompleted: false,
    survivalSquatsDone: 0,
    survivalMeditationSeconds: 0,
    completedOption: null,
  };
}

export function isStoreLockedByDebt(stats: CharacterStats): {
  isLocked: boolean;
  hasIbadahDebt: boolean;
  hasGoldDebt: boolean;
  goldDebtAmount: number;
} {
  const hasIbadahDebt = stats.isGoldFrozen || stats.ibadahDebt > 0;
  const hasGoldDebt = stats.gold < 0;
  return {
    isLocked: hasIbadahDebt || hasGoldDebt,
    hasIbadahDebt,
    hasGoldDebt,
    goldDebtAmount: hasGoldDebt ? Math.abs(stats.gold) : 0,
  };
}

export function isExtendedLockoutActive(penaltyZone: PenaltyZoneState): boolean {
  return penaltyZone.isActive && !penaltyZone.extendedLockoutLifted;
}

export function getSurvivalDeadlineStatus(now: Date = new Date()): {
  isPastNoon: boolean;
  remainingSeconds: number;
} {
  const noon = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    PENALTY_CONSTANTS.SURVIVAL_DEADLINE_HOUR,
    0,
    0,
    0,
  );
  const diffMs = noon.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { isPastNoon: true, remainingSeconds: 0 };
  }
  return {
    isPastNoon: false,
    remainingSeconds: Math.ceil(diffMs / 1000),
  };
}

export function appendHistoryEvent(
  historyLog: SystemHistoryEvent[],
  event: Omit<SystemHistoryEvent, 'id'>,
): SystemHistoryEvent[] {
  const nextId = historyLog.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  return [{ ...event, id: nextId }, ...historyLog].slice(0, PENALTY_CONSTANTS.MAX_HISTORY_EVENTS);
}

export function activatePenaltyZone(
  stats: CharacterStats,
  historyLog: SystemHistoryEvent[],
  params: {
    sourceDate: string;
    activeDate: string;
    failedCount: number;
    nowMs: number;
  },
): {
  stats: CharacterStats;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification;
} {
  const newGold = stats.gold - PENALTY_CONSTANTS.GOLD_PENALTY;
  const actualSenDecay = stats.sen > 1 ? PENALTY_CONSTANTS.SEN_DECAY : 0;
  const nextStats: CharacterStats = {
    ...stats,
    gold: newGold,
    sen: Math.max(1, stats.sen - actualSenDecay),
  };

  const penaltyZone: PenaltyZoneState = {
    isActive: true,
    triggeredForDate: params.activeDate,
    sourceFailedDate: params.sourceDate,
    failedQuestCount: params.failedCount,
    goldPenaltyApplied: PENALTY_CONSTANTS.GOLD_PENALTY,
    decayedSen: actualSenDecay,
    extendedLockoutLifted: false,
    survivalQuestCompleted: false,
    survivalSquatsDone: 0,
    survivalMeditationSeconds: 0,
    completedOption: null,
  };

  const nextHistory = appendHistoryEvent(historyLog, {
    timestamp: params.nowMs,
    date: params.activeDate,
    category: 'PENALTY',
    severity: 'CRITICAL',
    message:
      '[SYSTEM CRITICAL: Daily Quest Incomplete. Failure to clear baseline objectives. Penalty Zone activated.]',
  });

  const notification: SystemNotification = {
    type: 'PENALTY_ZONE_ACTIVATED',
    failedCount: params.failedCount,
    sourceDate: params.sourceDate,
    goldDeducted: PENALTY_CONSTANTS.GOLD_PENALTY,
    newGold,
    senDecayed: actualSenDecay,
  };

  return {
    stats: nextStats,
    penaltyZone,
    historyLog: nextHistory,
    notification,
  };
}

export function evaluatePastDailyCoreDays(
  stats: CharacterStats,
  dailyCoreByDate: Record<string, DailyCoreRecord>,
  currentPenaltyZone: PenaltyZoneState,
  historyLog: SystemHistoryEvent[],
  todayDateStr: string,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
} {
  const nextByDate: Record<string, DailyCoreRecord> = { ...dailyCoreByDate };
  const pastDates = Object.keys(nextByDate)
    .filter((dateStr) => dateStr < todayDateStr)
    .sort();

  let latestFailedDate: string | null = null;
  let latestFailedCount = 0;

  for (const dateStr of pastDates) {
    const rec = nextByDate[dateStr];
    if (!rec || rec.evaluated) continue;

    const completed = countCompletedCoreQuests(rec);
    const failed = PENALTY_CONSTANTS.TOTAL_CORE_QUESTS - completed;
    nextByDate[dateStr] = {
      ...rec,
      evaluated: true,
    };

    if (failed > 0) {
      latestFailedDate = dateStr;
      latestFailedCount = failed;
    }
  }

  if (!latestFailedDate) {
    return {
      stats,
      dailyCoreByDate: nextByDate,
      penaltyZone: currentPenaltyZone,
      historyLog,
      notification: null,
    };
  }

  const activated = activatePenaltyZone(stats, historyLog, {
    sourceDate: latestFailedDate,
    activeDate: todayDateStr,
    failedCount: latestFailedCount,
    nowMs,
  });

  return {
    stats: activated.stats,
    dailyCoreByDate: nextByDate,
    penaltyZone: activated.penaltyZone,
    historyLog: activated.historyLog,
    notification: activated.notification,
  };
}

export function finalizeDailyCoreDay(
  stats: CharacterStats,
  dailyCoreByDate: Record<string, DailyCoreRecord>,
  currentPenaltyZone: PenaltyZoneState,
  historyLog: SystemHistoryEvent[],
  todayDateStr: string,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
} {
  const record = dailyCoreByDate[todayDateStr];
  if (!record || record.evaluated) {
    return {
      stats,
      dailyCoreByDate,
      penaltyZone: currentPenaltyZone,
      historyLog,
      notification: null,
    };
  }

  const completed = countCompletedCoreQuests(record);
  const failedCount = PENALTY_CONSTANTS.TOTAL_CORE_QUESTS - completed;
  const nextByDate: Record<string, DailyCoreRecord> = {
    ...dailyCoreByDate,
    [todayDateStr]: {
      ...record,
      evaluated: true,
    },
  };

  if (failedCount === 0) {
    const nextHistory = appendHistoryEvent(historyLog, {
      timestamp: nowMs,
      date: todayDateStr,
      category: 'QUEST',
      severity: 'SUCCESS',
      message: `[SYSTEM REPORT: 10/10 Layer 1 Non-Negotiables cleared on ${todayDateStr}. Baseline secured.]`,
    });
    return {
      stats,
      dailyCoreByDate: nextByDate,
      penaltyZone: currentPenaltyZone,
      historyLog: nextHistory,
      notification: {
        type: 'QUEST_COMPLETED',
        questName: `Layer 1 Daily Baseline Secured (${todayDateStr})`,
        xp: 0,
        gold: 0,
        statType: StatType.SEN,
        statIncrease: 0,
      },
    };
  }

  const activated = activatePenaltyZone(stats, historyLog, {
    sourceDate: todayDateStr,
    activeDate: todayDateStr,
    failedCount,
    nowMs,
  });

  return {
    stats: activated.stats,
    dailyCoreByDate: nextByDate,
    penaltyZone: activated.penaltyZone,
    historyLog: activated.historyLog,
    notification: activated.notification,
  };
}

export function updateSurvivalSquats(
  penaltyZone: PenaltyZoneState,
  deltaSquats: number,
  squatTarget: number = PENALTY_CONSTANTS.SURVIVAL_SQUATS_TARGET,
): PenaltyZoneState {
  if (!penaltyZone.isActive || penaltyZone.survivalQuestCompleted) {
    return penaltyZone;
  }
  const safeTarget = Math.max(50, Math.round(squatTarget));
  const nextSquats = Math.max(
    0,
    Math.min(safeTarget, penaltyZone.survivalSquatsDone + Math.round(deltaSquats)),
  );
  return {
    ...penaltyZone,
    survivalSquatsDone: nextSquats,
  };
}

export function completeSurvivalQuest(
  stats: CharacterStats,
  penaltyZone: PenaltyZoneState,
  historyLog: SystemHistoryEvent[],
  option: SurvivalOption,
  todayDateStr: string,
  nowMs: number = Date.now(),
  squatTarget: number = PENALTY_CONSTANTS.SURVIVAL_SQUATS_TARGET,
): {
  stats: CharacterStats;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
} {
  if (!penaltyZone.isActive || penaltyZone.survivalQuestCompleted) {
    return { stats, penaltyZone, historyLog, notification: null };
  }

  const safeTarget = Math.max(50, Math.round(squatTarget));
  const goldRestored = PENALTY_CONSTANTS.SURVIVAL_GOLD_WIPE;
  const senRestored = penaltyZone.decayedSen;

  const nextStats: CharacterStats = {
    ...stats,
    gold: stats.gold + goldRestored,
    sen: stats.sen + senRestored,
  };

  const nextPenalty: PenaltyZoneState = {
    ...penaltyZone,
    isActive: false,
    extendedLockoutLifted: true,
    survivalQuestCompleted: true,
    survivalSquatsDone:
      option === 'SQUATS' ? safeTarget : penaltyZone.survivalSquatsDone,
    survivalMeditationSeconds:
      option === 'MEDITATION'
        ? PENALTY_CONSTANTS.SURVIVAL_MEDITATION_SECONDS
        : penaltyZone.survivalMeditationSeconds,
    completedOption: option,
  };

  const optionLabel =
    option === 'SQUATS'
      ? `Option A (${safeTarget} Bodyweight Squats)`
      : 'Option B (15-Min Deep Breathing/Meditation)';

  const nextHistory = appendHistoryEvent(historyLog, {
    timestamp: nowMs,
    date: todayDateStr,
    category: 'PENALTY',
    severity: 'SUCCESS',
    message: `[SYSTEM REPORT: Survival Quest cleared via ${optionLabel}. ${goldRestored} Gold debt wiped, Extended Lockout lifted, +${senRestored} SEN restored.]`,
  });

  return {
    stats: nextStats,
    penaltyZone: nextPenalty,
    historyLog: nextHistory,
    notification: {
      type: 'SURVIVAL_QUEST_CLEARED',
      option,
      goldRestored,
      senRestored,
    },
  };
}

export function deployVitStreakShield(
  stats: CharacterStats,
  penaltyZone: PenaltyZoneState,
  vitAvailableShields: number,
  vitShieldsUsed: number,
  historyLog: SystemHistoryEvent[],
  todayDateStr: string,
  nowMs: number = Date.now(),
): {
  stats: CharacterStats;
  penaltyZone: PenaltyZoneState;
  vitShieldsUsed: number;
  historyLog: SystemHistoryEvent[];
  notification: SystemNotification | null;
} {
  if (!penaltyZone.isActive || vitAvailableShields <= 0) {
    return { stats, penaltyZone, vitShieldsUsed, historyLog, notification: null };
  }

  const goldRefunded = penaltyZone.goldPenaltyApplied;
  const senRestored = penaltyZone.decayedSen;
  const nextShieldsUsed = vitShieldsUsed + 1;
  const remainingShields = Math.max(0, vitAvailableShields - 1);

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

  const nextHistory = appendHistoryEvent(historyLog, {
    timestamp: nowMs,
    date: todayDateStr,
    category: 'PENALTY',
    severity: 'INFO',
    message: `[VIT PERK: Streak Protection Shield deployed! Refunded +${goldRefunded} G, restored +${senRestored} SEN, and lifted Penalty Zone (${remainingShields} shield(s) left).]`,
  });

  return {
    stats: nextStats,
    penaltyZone: nextPenalty,
    vitShieldsUsed: nextShieldsUsed,
    historyLog: nextHistory,
    notification: {
      type: 'VIT_SHIELD_DEPLOYED',
      goldRefunded,
      senRestored,
      remainingShields,
    },
  };
}
