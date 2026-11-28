import { PersistedSystemState, SystemNotification } from '../types/system';
import { DEFAULT_PRAYER_SETTINGS } from './prayerTimeCalculator';
import { createDefaultProfile } from './profileEngine';
import {
  createDefaultDailyCoreRecord,
  createDefaultStepProgression,
} from './dailyCoreEngine';
import {
  appendHistoryEvent,
  createDefaultPenaltyZone,
} from './penaltyEngine';
import {
  createDefaultBiomarkers,
  createDefaultBlueprintRewards,
} from './rankAndPerksEngine';
import {
  applyDailyQuestReset,
  createDefaultIbadah,
  createDefaultStats,
  evaluatePastIbadahDays,
  getLocalDateString,
} from './systemEngine';
import {
  createDefaultActiveBuffs,
  createDefaultActiveTimers,
  createDefaultDungeons,
  createDefaultManagedApps,
  createDefaultStreakState,
  createDefaultUserSettings,
  computeUnlockedTitles,
  evaluatePastDailyCoreDaysWithPolicy,
} from './systemOsEngine';
import {
  createDefaultSleepWakeState,
  detectAutomaticSleepWake,
  formatTime12hFromMs,
} from './sleepWakeEngine';
import {
  createDefaultAdaptiveCoachState,
  rolloverAdaptiveCoachState,
} from './adaptiveCoachEngine';

const STORAGE_KEY = 'solo_leveling_productivity_state_v1';

export interface LoadedStateResult {
  state: PersistedSystemState;
  startupNotification: SystemNotification | null;
}

export function createInitialPersistedState(now: Date = new Date()): PersistedSystemState {
  const todayStr = getLocalDateString(now);
  const profile = createDefaultProfile();
  const stepProgression = createDefaultStepProgression(profile.startingStepBaseline);
  const initialRewards = createDefaultBlueprintRewards().map((r) => ({
    ...r,
    durationMinutes:
      r.presetCode === 'E2-Gaming'
        ? 60
        : r.presetCode === 'E2-Streaming'
          ? 60
          : r.presetCode === 'E2-Social'
            ? 30
            : undefined,
    linkedAppId:
      r.presetCode === 'E2-Gaming'
        ? 'app-games'
        : r.presetCode === 'E2-Streaming'
          ? 'app-youtube'
          : r.presetCode === 'E2-Social'
            ? 'app-instagram'
            : undefined,
  }));
  const stats = createDefaultStats();
  const dungeons = createDefaultDungeons(now.getTime());
  const streak = createDefaultStreakState();

  return {
    stats,
    quests: [],
    rewards: initialRewards,
    ibadahByDate: {
      [todayStr]: createDefaultIbadah(todayStr),
    },
    dailyCoreByDate: {
      [todayStr]: createDefaultDailyCoreRecord(
        todayStr,
        'A',
        stepProgression.currentTargetSteps,
        now.getTime(),
      ),
    },
    stepProgression,
    calisthenicsNextDay: 'A',
    raidBailouts: [],
    penaltyZone: createDefaultPenaltyZone(),
    historyLog: [],
    biomarkers: createDefaultBiomarkers(),
    vitShieldsUsed: 0,
    prayerSettings: { ...DEFAULT_PRAYER_SETTINGS },
    profile,
    nextQuestId: 1,
    nextRewardId: initialRewards.length + 1,
    managedApps: createDefaultManagedApps(),
    activeAppSessions: [],
    dungeons,
    rpgBuffs: createDefaultActiveBuffs(),
    unlockedTitles: computeUnlockedTitles(stats, streak, dungeons, 0),
    settings: createDefaultUserSettings(),
    streak,
    activeTimers: createDefaultActiveTimers(),
    sleepWake: createDefaultSleepWakeState(now.getTime()),
    coach: createDefaultAdaptiveCoachState(todayStr),
  };
}

export function hydrateAndRolloverState(
  parsed: Partial<PersistedSystemState>,
  now: Date = new Date(),
): LoadedStateResult {
  const todayStr = getLocalDateString(now);
  const nowMs = now.getTime();

  const baseStats = parsed.stats
    ? { ...createDefaultStats(), ...parsed.stats }
    : createDefaultStats();
  const quests = Array.isArray(parsed.quests)
    ? applyDailyQuestReset(parsed.quests, nowMs)
    : [];
  const rewards = Array.isArray(parsed.rewards) ? parsed.rewards : [];
  const rawIbadahByDate =
    parsed.ibadahByDate && typeof parsed.ibadahByDate === 'object'
      ? { ...parsed.ibadahByDate }
      : {};

  const defaultUserSettings = createDefaultUserSettings();
  const settings = parsed.settings
    ? {
        ...defaultUserSettings,
        ...parsed.settings,
        coachingMode:
          parsed.settings.coachingMode === 'STRICT_SYSTEM' ? 'STRICT_SYSTEM' as const : 'ADAPTIVE_COACH' as const,
        ibadahEnabled:
          typeof parsed.settings.ibadahEnabled === 'boolean'
            ? parsed.settings.ibadahEnabled
            : defaultUserSettings.ibadahEnabled,
        mandatoryCoreIds:
          Array.isArray(parsed.settings.mandatoryCoreIds) &&
          parsed.settings.mandatoryCoreIds.length > 0
            ? parsed.settings.mandatoryCoreIds
            : defaultUserSettings.mandatoryCoreIds,
        background: {
          ...defaultUserSettings.background,
          ...(parsed.settings.background ?? {}),
        },
      }
    : defaultUserSettings;

  // 1. Evaluate un-evaluated past Ibadah days ONLY when Layer 0 Ibadah is active
  const ibadahRollover = settings.ibadahEnabled
    ? evaluatePastIbadahDays(baseStats, rawIbadahByDate, todayStr)
    : {
        stats: baseStats,
        ibadahByDate: rawIbadahByDate,
        newlyMissedTotal: 0,
        evaluatedDates: [] as string[],
      };
  if (!ibadahRollover.ibadahByDate[todayStr]) {
    ibadahRollover.ibadahByDate[todayStr] = createDefaultIbadah(todayStr);
  }

  const prayerSettings = parsed.prayerSettings
    ? { ...DEFAULT_PRAYER_SETTINGS, ...parsed.prayerSettings }
    : { ...DEFAULT_PRAYER_SETTINGS };

  const profile = parsed.profile
    ? {
        ...createDefaultProfile(),
        ...parsed.profile,
        emergencyContacts: Array.isArray(parsed.profile.emergencyContacts)
          ? parsed.profile.emergencyContacts
          : [],
      }
    : createDefaultProfile();

  const calisthenicsNextDay = parsed.calisthenicsNextDay === 'B' ? 'B' : 'A';

  const stepProgression = parsed.stepProgression
    ? {
        ...createDefaultStepProgression(profile.startingStepBaseline),
        ...parsed.stepProgression,
      }
    : createDefaultStepProgression(profile.startingStepBaseline);

  const rawDailyCoreByDate =
    parsed.dailyCoreByDate && typeof parsed.dailyCoreByDate === 'object'
      ? { ...parsed.dailyCoreByDate }
      : {};

  let historyLog = Array.isArray(parsed.historyLog) ? parsed.historyLog : [];

  if (ibadahRollover.newlyMissedTotal > 0) {
    historyLog = appendHistoryEvent(historyLog, {
      timestamp: nowMs,
      date: todayStr,
      category: 'IBADAH',
      severity: 'CRITICAL',
      message: `[SYSTEM WARNING: ${ibadahRollover.newlyMissedTotal} missed prayer(s) rolled into Qada Debt (${ibadahRollover.stats.ibadahDebt} total). Gold Frozen.]`,
    });
  }

  const existingPenaltyZone = parsed.penaltyZone
    ? { ...createDefaultPenaltyZone(), ...parsed.penaltyZone }
    : createDefaultPenaltyZone();

  const initialStreak = parsed.streak
    ? {
        ...createDefaultStreakState(),
        ...parsed.streak,
        clearedDates: Array.isArray(parsed.streak.clearedDates)
          ? parsed.streak.clearedDates
          : [],
      }
    : createDefaultStreakState();

  // 2. Evaluate un-evaluated past Layer 1 days against user's Mandatory Core policy + Coaching Mode
  const penaltyRollover = evaluatePastDailyCoreDaysWithPolicy({
    stats: ibadahRollover.stats,
    dailyCoreByDate: rawDailyCoreByDate,
    penaltyZone: existingPenaltyZone,
    historyLog,
    streak: initialStreak,
    profile,
    mandatoryIds: settings.mandatoryCoreIds,
    todayDateStr: todayStr,
    nowMs,
    coachingMode: settings.coachingMode,
  });

  const streak = penaltyRollover.streak;

  const dailyCoreByDate = { ...penaltyRollover.dailyCoreByDate };
  if (!dailyCoreByDate[todayStr]) {
    dailyCoreByDate[todayStr] = createDefaultDailyCoreRecord(
      todayStr,
      calisthenicsNextDay,
      stepProgression.currentTargetSteps,
      nowMs,
    );
  } else {
    dailyCoreByDate[todayStr] = {
      ...createDefaultDailyCoreRecord(
        todayStr,
        calisthenicsNextDay,
        stepProgression.currentTargetSteps,
        nowMs,
      ),
      ...dailyCoreByDate[todayStr],
    };
  }

  const raidBailouts = Array.isArray(parsed.raidBailouts) ? parsed.raidBailouts : [];
  const biomarkers = parsed.biomarkers
    ? { ...createDefaultBiomarkers(), ...parsed.biomarkers }
    : createDefaultBiomarkers();
  const vitShieldsUsed =
    typeof parsed.vitShieldsUsed === 'number' && parsed.vitShieldsUsed >= 0
      ? Math.floor(parsed.vitShieldsUsed)
      : 0;

  const managedApps =
    Array.isArray(parsed.managedApps) && parsed.managedApps.length > 0
      ? parsed.managedApps
      : createDefaultManagedApps();

  const activeAppSessions = Array.isArray(parsed.activeAppSessions)
    ? parsed.activeAppSessions.filter((s) => s.expiresAt > nowMs)
    : [];

  const dungeons = Array.isArray(parsed.dungeons)
    ? parsed.dungeons
    : createDefaultDungeons(nowMs);

  const rpgBuffs = parsed.rpgBuffs
    ? { ...createDefaultActiveBuffs(), ...parsed.rpgBuffs }
    : createDefaultActiveBuffs();

  const activeTimers = parsed.activeTimers
    ? { ...createDefaultActiveTimers(), ...parsed.activeTimers }
    : createDefaultActiveTimers();

  const totalFocusMinutes = Object.values(dailyCoreByDate).reduce(
    (sum, rec) => sum + (rec.f1FocusedMinutes || 0),
    0,
  );

  const unlockedTitles = computeUnlockedTitles(
    penaltyRollover.stats,
    streak,
    dungeons,
    totalFocusMinutes,
    Array.isArray(parsed.unlockedTitles) ? parsed.unlockedTitles : [],
  );

  const maxQuestId = quests.reduce((max, q) => Math.max(max, q.id), 0);
  const maxRewardId = rewards.reduce((max, r) => Math.max(max, r.id), 0);

  const startupNotification: SystemNotification | null =
    ibadahRollover.newlyMissedTotal > 0
      ? {
          type: 'IBADAH_DEBT_ALERT',
          missedCount: ibadahRollover.newlyMissedTotal,
          totalDebt: penaltyRollover.stats.ibadahDebt,
          evaluatedDates: ibadahRollover.evaluatedDates,
        }
      : penaltyRollover.notification;

  const rawSleepWake = parsed.sleepWake
    ? {
        ...createDefaultSleepWakeState(nowMs),
        ...parsed.sleepWake,
        recentSessions: Array.isArray(parsed.sleepWake.recentSessions)
          ? parsed.sleepWake.recentSessions
          : [],
      }
    : createDefaultSleepWakeState(nowMs);

  const sleepDetection = detectAutomaticSleepWake(rawSleepWake, profile, now);
  let finalHistoryLog = penaltyRollover.historyLog;
  if (sleepDetection.newlyDetectedSession) {
    const s = sleepDetection.newlyDetectedSession;
    dailyCoreByDate[todayStr] = {
      ...dailyCoreByDate[todayStr],
      r2LoggedSleepHours: s.durationHours,
      r2Completed:
        dailyCoreByDate[todayStr].r2Completed ||
        (s.curfewHonored && s.durationHours >= Math.max(4, profile.sleepHours - 0.5)),
    };
    finalHistoryLog = appendHistoryEvent(finalHistoryLog, {
      timestamp: nowMs,
      date: todayStr,
      category: 'OS',
      severity: 'INFO',
      message: `[SYSTEM AWAKENED: Auto-detected sleep ${formatTime12hFromMs(s.sleptAtMs)} → ${formatTime12hFromMs(s.wokeAtMs)} (${s.durationHours}h · ${s.quality}).]`,
    });
  }

  const coach = rolloverAdaptiveCoachState(parsed.coach, dailyCoreByDate, todayStr);

  return {
    state: {
      stats: penaltyRollover.stats,
      quests,
      rewards,
      ibadahByDate: ibadahRollover.ibadahByDate,
      dailyCoreByDate,
      stepProgression,
      calisthenicsNextDay,
      raidBailouts,
      penaltyZone: penaltyRollover.penaltyZone,
      historyLog: finalHistoryLog,
      biomarkers,
      vitShieldsUsed,
      prayerSettings,
      profile,
      nextQuestId: Math.max(parsed.nextQuestId ?? 1, maxQuestId + 1),
      nextRewardId: Math.max(parsed.nextRewardId ?? 1, maxRewardId + 1),
      managedApps,
      activeAppSessions,
      dungeons,
      rpgBuffs,
      unlockedTitles,
      settings,
      streak,
      activeTimers,
      sleepWake: sleepDetection.sleepWake,
      coach,
    },
    startupNotification,
  };
}

export function loadPersistedStateWithNotifications(now: Date = new Date()): LoadedStateResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialPersistedState(now), startupNotification: null };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSystemState>;
    return hydrateAndRolloverState(parsed, now);
  } catch {
    return { state: createInitialPersistedState(now), startupNotification: null };
  }
}

export function loadPersistedState(now: Date = new Date()): PersistedSystemState {
  return loadPersistedStateWithNotifications(now).state;
}

export function savePersistedState(state: PersistedSystemState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

export function exportStateToBackupJson(state: PersistedSystemState): string {
  return JSON.stringify(
    {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2,
  );
}

export function importStateFromBackupJson(
  rawJson: string,
  now: Date = new Date(),
): { state: PersistedSystemState | null; error: string | null } {
  try {
    const parsed = JSON.parse(rawJson) as {
      data?: Partial<PersistedSystemState>;
    } & Partial<PersistedSystemState>;
    const payload = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!payload.stats || !payload.profile) {
      return { state: null, error: 'Invalid backup file: missing Hunter profile or stats.' };
    }
    const hydrated = hydrateAndRolloverState(payload, now);
    return { state: hydrated.state, error: null };
  } catch {
    return { state: null, error: 'Could not parse JSON backup file.' };
  }
}

export function resetToZeroState(now: Date = new Date()): PersistedSystemState {
  const fresh = createInitialPersistedState(now);
  fresh.profile.onboardingCompleted = true;
  savePersistedState(fresh);
  return fresh;
}
