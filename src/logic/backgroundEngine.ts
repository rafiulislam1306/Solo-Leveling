import {
  ActiveAppSession,
  BackgroundSettings,
  DailyCoreRecord,
  HunterProfile,
  IbadahRecord,
  PRAYER_NAMES,
  PersistedSystemState,
  PrayerName,
  SystemNotification,
} from '../types/system';
import { computeBiologicalSchedule } from './profileEngine';
import { createDefaultIbadah, getLocalDateString } from './systemEngine';
import { countMandatoryCoreProgress } from './systemOsEngine';
import { createDefaultDailyCoreRecord } from './dailyCoreEngine';
import {
  detectAutomaticSleepWake,
  formatTime12hFromMs,
} from './sleepWakeEngine';
import { appendHistoryEvent, isExtendedLockoutActive } from './penaltyEngine';
import { hydrateAndRolloverState } from './storage';

const ALERT_WINDOW_MINUTES = 15;

export interface BackgroundAlert {
  key: string;
  title: string;
  body: string;
  tag: string;
  category: 'PRAYER' | 'RAID' | 'SESSION' | 'CURFEW' | 'TIMER';
  requireInteraction?: boolean;
}

export function createDefaultBackgroundSettings(): BackgroundSettings {
  return {
    notificationsEnabled: false,
    prayerAlertsEnabled: true,
    timerAlertsEnabled: true,
    sessionExpiryAlertsEnabled: true,
    curfewAlertsEnabled: true,
    wakeLockDuringRaid: true,
    appBadgeEnabled: true,
  };
}

function isPrayerCompletedInRecord(record: IbadahRecord, prayer: PrayerName): boolean {
  switch (prayer) {
    case 'Fajr':
      return record.fajrCompleted;
    case 'Dhuhr':
      return record.dhuhrCompleted;
    case 'Asr':
      return record.asrCompleted;
    case 'Maghrib':
      return record.maghribCompleted;
    case 'Isha':
      return record.ishaCompleted;
  }
}

/**
 * Parses either 12-hour ("05:15 AM", "12:00 PM", "10:00 PM") or 24-hour ("22:00")
 * clock strings into minutes since midnight [0, 1439].
 */
export function parseClockTimeToMinutes(timeStr: string): number | null {
  const trimmed = timeStr.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3]?.toUpperCase();
  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'AM') {
      hours = hours === 12 ? 0 : hours;
    } else {
      hours = hours === 12 ? 12 : hours + 12;
    }
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
}

/**
 * Checks if `nowMinutes` is within `[targetMinutes, targetMinutes + windowMinutes]`
 * on a 24-hour clock (handling midnight wrap cleanly).
 */
export function isWithinAlertWindow(
  nowMinutes: number,
  targetMinutes: number,
  windowMinutes: number = ALERT_WINDOW_MINUTES,
): boolean {
  const diff = (nowMinutes - targetMinutes + 1440) % 1440;
  return diff >= 0 && diff <= windowMinutes;
}

/**
 * Prunes date-scoped deduplication keys from previous days while preserving
 * today's keys and active timer/session keys (capped to prevent unbounded growth).
 */
export function pruneSentAlertKeys(keys: string[], todayStr: string): string[] {
  const dateRegex = /(\d{4}-\d{2}-\d{2})/;
  const filtered = keys.filter((key) => {
    const match = key.match(dateRegex);
    if (!match) return true;
    return match[1] === todayStr;
  });
  return filtered.slice(-80);
}

export interface EvaluateBackgroundAlertsParams {
  state: PersistedSystemState;
  prayerTimes: Record<PrayerName, string>;
  sentAlertKeys: string[];
  now?: Date;
}

export interface EvaluateBackgroundAlertsResult {
  alertsToSend: BackgroundAlert[];
  nextSentKeys: string[];
  expiredSessions: ActiveAppSession[];
  completedDeepRaid: boolean;
}

/**
 * Pure background alert evaluator. Designed to run both periodically while the
 * app is open and immediately upon resuming from background/lockscreen so
 * throttled browsers never drop alerts or spam duplicates.
 */
export function evaluateBackgroundAlerts(
  params: EvaluateBackgroundAlertsParams,
): EvaluateBackgroundAlertsResult {
  const now = params.now ?? new Date();
  const nowMs = now.getTime();
  const todayStr = getLocalDateString(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const pruned = pruneSentAlertKeys(params.sentAlertKeys, todayStr);
  const sentSet = new Set(pruned);
  const alertsToSend: BackgroundAlert[] = [];

  const expiredSessions = params.state.activeAppSessions.filter((s) => s.expiresAt <= nowMs);
  const deepRaid = params.state.activeTimers.deepRaid;
  const completedDeepRaid = Boolean(
    deepRaid && deepRaid.startedAt + deepRaid.durationMinutes * 60_000 <= nowMs,
  );

  const bg = params.state.settings.background ?? createDefaultBackgroundSettings();
  if (!bg.notificationsEnabled) {
    return {
      alertsToSend: [],
      nextSentKeys: Array.from(sentSet),
      expiredSessions,
      completedDeepRaid,
    };
  }

  const emitOnce = (alert: BackgroundAlert) => {
    if (sentSet.has(alert.key)) return;
    sentSet.add(alert.key);
    alertsToSend.push(alert);
  };

  // 1. Expired Tier 2 / Tier 3 App Sessions
  if (bg.sessionExpiryAlertsEnabled) {
    for (const session of expiredSessions) {
      emitOnce({
        key: `session:${session.id}`,
        title: `${session.appName} Session Ended`,
        body:
          session.kind === 'GOLD_PASS'
            ? `Your Dopamine Vault pass for ${session.appName} expired. Return to Hunter's System.`
            : `Your intentional timebox for ${session.appName} ended. Close it and return to focus.`,
        tag: `hunter-session-${session.appId}`,
        category: 'SESSION',
        requireInteraction: true,
      });
    }
  }

  // 2. Active Background Timers (Deep Raid, Sunlight, Survival Meditation)
  if (bg.timerAlertsEnabled) {
    if (deepRaid && completedDeepRaid) {
      emitOnce({
        key: `raid:${deepRaid.startedAt}`,
        title: 'Dungeon Raid Cleared',
        body: deepRaid.dungeonTitle
          ? `${deepRaid.durationMinutes}m Deep Raid on "${deepRaid.dungeonTitle}" is complete. Open Hunter's System to claim your XP & Gold.`
          : `${deepRaid.durationMinutes}m Deep Raid is complete. Open Hunter's System to claim your XP & Gold.`,
        tag: 'hunter-deep-raid',
        category: 'RAID',
        requireInteraction: true,
      });
    }

    const sunlight = params.state.activeTimers.sunlight;
    if (sunlight && sunlight.startedAt + sunlight.durationSeconds * 1000 <= nowMs) {
      emitOnce({
        key: `timer:sunlight:${sunlight.startedAt}`,
        title: 'Morning Sunlight Complete',
        body: 'Circadian anchor secured. Open Hunter’s System to claim your Vitality buff.',
        tag: 'hunter-sunlight',
        category: 'TIMER',
      });
    }

    const meditation = params.state.activeTimers.meditation;
    if (meditation && meditation.startedAt + meditation.durationSeconds * 1000 <= nowMs) {
      emitOnce({
        key: `timer:meditation:${meditation.startedAt}`,
        title: 'Survival Meditation Complete',
        body: 'Penalty survival timer finished. Open Hunter’s System to clear the Penalty Zone.',
        tag: 'hunter-meditation',
        category: 'TIMER',
        requireInteraction: true,
      });
    }
  }

  // 3. Layer 0 Ibadah Prayer Alerts (only when Layer 0 Ibadah is active)
  if (params.state.settings.ibadahEnabled && bg.prayerAlertsEnabled) {
    const ibadahToday = params.state.ibadahByDate[todayStr] ?? createDefaultIbadah(todayStr);
    for (const prayer of PRAYER_NAMES) {
      if (isPrayerCompletedInRecord(ibadahToday, prayer)) continue;
      const formattedTime = params.prayerTimes[prayer];
      if (!formattedTime || formattedTime === '--:--') continue;
      const targetMin = parseClockTimeToMinutes(formattedTime);
      if (targetMin !== null && isWithinAlertWindow(nowMinutes, targetMin)) {
        emitOnce({
          key: `prayer:${todayStr}:${prayer}`,
          title: `${prayer} Prayer Time (${formattedTime})`,
          body: `Layer 0 Ibadah reminder: pause distractions and secure ${prayer} to keep your Gold unfrozen.`,
          tag: `hunter-prayer-${prayer.toLowerCase()}`,
          category: 'PRAYER',
        });
      }
    }
  }

  // 4. Night Shutdown Curfew Alert
  if (bg.curfewAlertsEnabled) {
    const dailyCoreToday = params.state.dailyCoreByDate[todayStr];
    if (!dailyCoreToday?.r3Completed) {
      const bioSchedule = computeBiologicalSchedule(
        params.state.profile.bedtime,
        params.state.profile.sleepHours,
        isExtendedLockoutActive(params.state.penaltyZone),
      );
      const curfewMin = parseClockTimeToMinutes(bioSchedule.shutdownCurfew);
      if (curfewMin !== null && isWithinAlertWindow(nowMinutes, curfewMin)) {
        emitOnce({
          key: `curfew:${todayStr}`,
          title: 'Night Shutdown Curfew Active',
          body: `Dopamine Vault apps are now sealed (${bioSchedule.shutdownCurfew}). Wind down to protect tomorrow's Vitality.`,
          tag: 'hunter-curfew',
          category: 'CURFEW',
        });
      }
    }
  }

  return {
    alertsToSend,
    nextSentKeys: Array.from(sentSet),
    expiredSessions,
    completedDeepRaid,
  };
}

/**
 * Computes the home screen App Icon Badge count: remaining mandatory daily core
 * pillars + unpaid Ibadah Qada debt. Returns 0 when today's mandate is clear.
 */
export function computeAppBadgeCount(
  dailyCoreToday: DailyCoreRecord,
  profile: HunterProfile,
  mandatoryCoreIds: PersistedSystemState['settings']['mandatoryCoreIds'],
  ibadahDebt: number,
  ibadahEnabled: boolean = true,
): number {
  const progress = countMandatoryCoreProgress(dailyCoreToday, profile, mandatoryCoreIds);
  const remainingCore = Math.max(0, progress.total - progress.done);
  const safeDebt = ibadahEnabled ? Math.max(0, Math.floor(ibadahDebt || 0)) : 0;
  return remainingCore + safeDebt;
}

export interface ResumeReconciliationResult {
  state: PersistedSystemState;
  todayStr: string;
  changed: boolean;
  expiredSessions: ActiveAppSession[];
  startupNotification: SystemNotification | null;
}

/**
 * Immediately reconciles background elapsed time when the app returns to the
 * foreground: midnight rollover, overnight sleep/wake auto-detection, and
 * expired Tier 2 / Tier 3 app session cleanup.
 */
export function reconcileStateOnResume(
  prev: PersistedSystemState,
  knownTodayStr: string,
  now: Date = new Date(),
): ResumeReconciliationResult {
  const nowMs = now.getTime();
  const currentDay = getLocalDateString(now);
  const expiredSessions = prev.activeAppSessions.filter((s) => s.expiresAt <= nowMs);

  // Calendar day rolled over while backgrounded -> run full rollover immediately
  if (currentDay !== knownTodayStr) {
    const rolled = hydrateAndRolloverState(prev, now);
    return {
      state: rolled.state,
      todayStr: currentDay,
      changed: true,
      expiredSessions,
      startupNotification: rolled.startupNotification,
    };
  }

  // Same calendar day: check overnight sleep detection + expired app sessions + heartbeat
  const detection = detectAutomaticSleepWake(prev.sleepWake, prev.profile, now);
  const nextActiveSessions =
    expiredSessions.length > 0
      ? prev.activeAppSessions.filter((s) => s.expiresAt > nowMs)
      : prev.activeAppSessions;

  if (detection.newlyDetectedSession) {
    const s = detection.newlyDetectedSession;
    const baseRec =
      prev.dailyCoreByDate[currentDay] ??
      createDefaultDailyCoreRecord(
        currentDay,
        prev.calisthenicsNextDay,
        prev.stepProgression.currentTargetSteps,
        nowMs,
      );
    const nextCoreRec = {
      ...baseRec,
      r2LoggedSleepHours: s.durationHours,
      r2Completed:
        baseRec.r2Completed ||
        (s.curfewHonored && s.durationHours >= Math.max(4, prev.profile.sleepHours - 0.5)),
    };

    return {
      state: {
        ...prev,
        activeAppSessions: nextActiveSessions,
        dailyCoreByDate: {
          ...prev.dailyCoreByDate,
          [currentDay]: nextCoreRec,
        },
        historyLog: appendHistoryEvent(prev.historyLog, {
          timestamp: nowMs,
          date: currentDay,
          category: 'OS',
          severity: 'INFO',
          message: `[SYSTEM AWAKENED: Auto-detected sleep ${formatTime12hFromMs(s.sleptAtMs)} → ${formatTime12hFromMs(s.wokeAtMs)} (${s.durationHours}h · ${s.quality}).]`,
        }),
        sleepWake: detection.sleepWake,
      },
      todayStr: currentDay,
      changed: true,
      expiredSessions,
      startupNotification: null,
    };
  }

  const heartbeatDue = nowMs - (prev.sleepWake.lastActiveAtMs || 0) >= 60_000;
  if (expiredSessions.length === 0 && !heartbeatDue) {
    return {
      state: prev,
      todayStr: currentDay,
      changed: false,
      expiredSessions: [],
      startupNotification: null,
    };
  }

  return {
    state: {
      ...prev,
      activeAppSessions: nextActiveSessions,
      sleepWake: {
        ...prev.sleepWake,
        lastActiveAtMs: nowMs,
      },
    },
    todayStr: currentDay,
    changed: true,
    expiredSessions,
    startupNotification: null,
  };
}
