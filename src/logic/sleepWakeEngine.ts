import {
  DailyCoreRecord,
  DetectedSleepSession,
  DungeonProject,
  HunterProfile,
  IbadahRecord,
  PrayerName,
  SleepDetectionSource,
  SleepQualityTier,
  SleepWakeState,
} from '../types/system';
import {
  computeAdjustedHydrationPlan,
  formatMinutesTo12Hour,
  parseTimeToMinutes,
} from './profileEngine';
import { getLocalDateString } from './systemEngine';
import { getNextPrayerInfo, isMorningBootWindowActive } from './systemOsEngine';

const MIN_OVERNIGHT_SLEEP_HOURS = 3.0;
const MAX_OVERNIGHT_SLEEP_HOURS = 14.0;
const CURFEW_GRACE_MINUTES = 15;

export function createDefaultSleepWakeState(nowMs: number = Date.now()): SleepWakeState {
  return {
    lastActiveAtMs: nowMs,
    todaySession: null,
    recentSessions: [],
    autoDetectEnabled: true,
  };
}

export function formatTime12hFromMs(timestampMs: number): string {
  const d = new Date(timestampMs);
  const mins = d.getHours() * 60 + d.getMinutes();
  return formatMinutesTo12Hour(mins);
}

export function formatTime24hFromMs(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function classifySleepQuality(
  durationHours: number,
  targetHours: number,
): SleepQualityTier {
  const safeTarget = Math.max(4, targetHours);
  if (durationHours >= safeTarget - 0.5) return 'PEAK';
  if (durationHours >= safeTarget - 1.5) return 'STEADY';
  return 'LOW';
}

/**
 * Checks whether the detected sleep start timestamp honored the user's configured
 * bedtime (with a realistic 15-minute grace window).
 */
export function didHonorCurfew(sleptAtMs: number, bedtime24: string): boolean {
  const bedtimeMin = parseTimeToMinutes(bedtime24);
  const d = new Date(sleptAtMs);
  const sleptMin = d.getHours() * 60 + d.getMinutes();

  // Compute signed shortest circular distance (sleptMin - bedtimeMin) in [-720, +720]
  let delta = sleptMin - bedtimeMin;
  if (delta > 720) delta -= 1440;
  if (delta < -720) delta += 1440;

  // Honored if asleep up to 3h before bedtime through +15m after bedtime
  return delta >= -180 && delta <= CURFEW_GRACE_MINUTES;
}

function isWithinNightSleepWindow(timestampMs: number, bedtime24: string): boolean {
  const bedtimeMin = parseTimeToMinutes(bedtime24);
  const d = new Date(timestampMs);
  const mins = d.getHours() * 60 + d.getMinutes();

  let delta = mins - bedtimeMin;
  if (delta > 720) delta -= 1440;
  if (delta < -720) delta += 1440;

  // Between 2.5 hours before bedtime and 5 hours after bedtime
  return delta >= -150 && delta <= 300;
}

export interface AutoSleepDetectionResult {
  sleepWake: SleepWakeState;
  newlyDetectedSession: DetectedSleepSession | null;
}

/**
 * Passively infers sleep & wake-up times from overnight inactivity without requiring
 * manual entry. In the Web Preview this tracks app/tab inactivity gaps; on Native
 * Android (Phase 2) it receives exact lockscreen screen-off & first-unlock events.
 */
export function detectAutomaticSleepWake(
  current: SleepWakeState,
  profile: HunterProfile,
  now: Date = new Date(),
): AutoSleepDetectionResult {
  const nowMs = now.getTime();
  const todayStr = getLocalDateString(now);

  // Preserve valid session already recorded for today
  const existingToday =
    current.todaySession && current.todaySession.date === todayStr
      ? current.todaySession
      : null;

  if (!current.autoDetectEnabled || existingToday) {
    return {
      sleepWake: {
        ...current,
        todaySession: existingToday,
        lastActiveAtMs: Math.max(current.lastActiveAtMs || 0, nowMs),
      },
      newlyDetectedSession: null,
    };
  }

  const lastActiveMs = current.lastActiveAtMs;
  if (!lastActiveMs || lastActiveMs >= nowMs) {
    return {
      sleepWake: {
        ...current,
        todaySession: null,
        lastActiveAtMs: nowMs,
      },
      newlyDetectedSession: null,
    };
  }

  const gapHours = (nowMs - lastActiveMs) / 3_600_000;
  const crossedCalendarDay = getLocalDateString(new Date(lastActiveMs)) < todayStr;
  const startedInNightWindow = isWithinNightSleepWindow(lastActiveMs, profile.bedtime);

  const qualifiesAsSleep =
    gapHours >= MIN_OVERNIGHT_SLEEP_HOURS &&
    gapHours <= MAX_OVERNIGHT_SLEEP_HOURS &&
    (crossedCalendarDay || startedInNightWindow);

  if (!qualifiesAsSleep) {
    return {
      sleepWake: {
        ...current,
        todaySession: null,
        lastActiveAtMs: nowMs,
      },
      newlyDetectedSession: null,
    };
  }

  const roundedHours = Math.round(gapHours * 10) / 10;
  const session: DetectedSleepSession = {
    id: `sleep-${todayStr}-${nowMs}`,
    date: todayStr,
    sleptAtMs: lastActiveMs,
    wokeAtMs: nowMs,
    durationHours: roundedHours,
    targetHours: profile.sleepHours,
    quality: classifySleepQuality(roundedHours, profile.sleepHours),
    source: 'AUTO_INACTIVITY',
    curfewHonored: didHonorCurfew(lastActiveMs, profile.bedtime),
    briefingAcknowledged: false,
  };

  const mergedHistory = [
    session,
    ...current.recentSessions.filter((s) => s.date !== todayStr),
  ].slice(0, 14);

  return {
    sleepWake: {
      ...current,
      lastActiveAtMs: nowMs,
      todaySession: session,
      recentSessions: mergedHistory,
    },
    newlyDetectedSession: session,
  };
}

/**
 * Builds a realistic baseline sleep preview session (used only when the user manually
 * opens Morning Briefing on Day 1 before their first overnight gap has elapsed).
 */
export function buildBaselinePreviewSession(
  profile: HunterProfile,
  now: Date = new Date(),
): DetectedSleepSession {
  const todayStr = getLocalDateString(now);
  const bedtimeMin = parseTimeToMinutes(profile.bedtime);
  const wakeMin = (bedtimeMin + Math.round(profile.sleepHours * 60)) % 1440;

  const wakeDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Math.floor(wakeMin / 60),
    wakeMin % 60,
    0,
    0,
  );
  const sleptAtMs = wakeDate.getTime() - Math.round(profile.sleepHours * 3_600_000);
  const durationHours = Math.round(profile.sleepHours * 10) / 10;

  return {
    id: `sleep-preview-${todayStr}`,
    date: todayStr,
    sleptAtMs,
    wokeAtMs: wakeDate.getTime(),
    durationHours,
    targetHours: profile.sleepHours,
    quality: classifySleepQuality(durationHours, profile.sleepHours),
    source: 'BASELINE_PREVIEW',
    curfewHonored: true,
    briefingAcknowledged: false,
  };
}

/**
 * Allows optional 1-tap adjustment of detected sleep/wake HH:MM times without forcing
 * manual logging. Automatically handles overnight wrap (e.g., 23:15 -> 06:00).
 */
export function adjustSleepWakeSession(
  current: SleepWakeState,
  profile: HunterProfile,
  sleptTime24: string,
  wokeTime24: string,
  now: Date = new Date(),
  source: SleepDetectionSource = 'ADJUSTED',
): SleepWakeState {
  const todayStr = getLocalDateString(now);
  const sleptMin = parseTimeToMinutes(sleptTime24);
  const wokeMin = parseTimeToMinutes(wokeTime24);

  const wokeDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Math.floor(wokeMin / 60),
    wokeMin % 60,
    0,
    0,
  );

  let sleptDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Math.floor(sleptMin / 60),
    sleptMin % 60,
    0,
    0,
  );

  // If bedtime is later on the clock than wake time (e.g. 23:15 -> 05:30), sleep started yesterday
  if (sleptDate.getTime() >= wokeDate.getTime()) {
    sleptDate = new Date(sleptDate.getTime() - 24 * 3_600_000);
  }

  const durationHours = Math.max(
    0.5,
    Math.round(((wokeDate.getTime() - sleptDate.getTime()) / 3_600_000) * 10) / 10,
  );

  const updated: DetectedSleepSession = {
    id: current.todaySession?.id ?? `sleep-${todayStr}-${now.getTime()}`,
    date: todayStr,
    sleptAtMs: sleptDate.getTime(),
    wokeAtMs: wokeDate.getTime(),
    durationHours,
    targetHours: profile.sleepHours,
    quality: classifySleepQuality(durationHours, profile.sleepHours),
    source,
    curfewHonored: didHonorCurfew(sleptDate.getTime(), profile.bedtime),
    briefingAcknowledged: current.todaySession?.briefingAcknowledged ?? true,
  };

  const mergedHistory = [
    updated,
    ...current.recentSessions.filter((s) => s.date !== todayStr),
  ].slice(0, 14);

  return {
    ...current,
    lastActiveAtMs: now.getTime(),
    todaySession: updated,
    recentSessions: mergedHistory,
  };
}

export interface LiveWakeAnchors {
  wakeTimeLabel: string;
  morningBootEndLabel: string;
  caffeineUnlockLabel: string;
  isAnchoredToDetectedWake: boolean;
}

/**
 * Anchors today's Morning Boot Sanctuary and 90-minute Caffeine Buffer to the user's
 * ACTUAL detected wake-up time (falling back to profile baseline if not yet detected).
 */
export function computeLiveWakeAnchors(
  session: DetectedSleepSession | null,
  profile: HunterProfile,
  morningBootHours: number,
): LiveWakeAnchors {
  if (session && session.source !== 'BASELINE_PREVIEW') {
    const wokeDate = new Date(session.wokeAtMs);
    const wakeMin = wokeDate.getHours() * 60 + wokeDate.getMinutes();
    const bootEndMin = (wakeMin + Math.round(morningBootHours * 60)) % 1440;
    const caffeineMin = (wakeMin + 90) % 1440;
    return {
      wakeTimeLabel: formatMinutesTo12Hour(wakeMin),
      morningBootEndLabel: formatMinutesTo12Hour(bootEndMin),
      caffeineUnlockLabel: formatMinutesTo12Hour(caffeineMin),
      isAnchoredToDetectedWake: true,
    };
  }

  const bedtimeMin = parseTimeToMinutes(profile.bedtime);
  const wakeMin = (bedtimeMin + Math.round(profile.sleepHours * 60)) % 1440;
  const bootEndMin = (wakeMin + Math.round(morningBootHours * 60)) % 1440;
  const caffeineMin = (wakeMin + 90) % 1440;
  return {
    wakeTimeLabel: formatMinutesTo12Hour(wakeMin),
    morningBootEndLabel: formatMinutesTo12Hour(bootEndMin),
    caffeineUnlockLabel: formatMinutesTo12Hour(caffeineMin),
    isAnchoredToDetectedWake: false,
  };
}

/**
 * Checks if the Morning Boot Sanctuary firewall is active right now, preferring
 * the user's real detected wake timestamp over the static schedule when available.
 */
export function isMorningBootActiveWithWake(
  session: DetectedSleepSession | null,
  profile: HunterProfile,
  morningBootHours: number,
  f2Completed: boolean,
  now: Date = new Date(),
): boolean {
  if (f2Completed) return false;
  if (session && session.source !== 'BASELINE_PREVIEW') {
    const nowMs = now.getTime();
    const bootEndMs = session.wokeAtMs + morningBootHours * 3_600_000;
    return nowMs >= session.wokeAtMs && nowMs < bootEndMs;
  }
  return isMorningBootWindowActive(
    profile.bedtime,
    profile.sleepHours,
    morningBootHours,
    f2Completed,
    now,
  );
}

export interface AwakeningBriefingPlan {
  headline: string;
  recoveryTitle: string;
  recoveryDirective: string;
  recommendedRaidMinutes: 25 | 50;
  hydrationTargetMl: number;
  nextPrayerLabel: string;
  primaryGateTitle: string | null;
  primaryFloorTitle: string | null;
  anchors: LiveWakeAnchors;
}

export function buildAwakeningBriefing(params: {
  session: DetectedSleepSession;
  profile: HunterProfile;
  ibadahToday: IbadahRecord;
  prayerTimes: Record<PrayerName, string>;
  dailyCoreToday: DailyCoreRecord;
  pinnedDungeon: DungeonProject | null;
  morningBootHours: number;
  now?: Date;
}): AwakeningBriefingPlan {
  const now = params.now ?? new Date();
  const hydration = computeAdjustedHydrationPlan(
    params.profile.weightKg,
    params.profile.activityLevel,
    params.profile.climate,
  );
  const nextPrayer = getNextPrayerInfo(params.prayerTimes, params.ibadahToday, now);
  const anchors = computeLiveWakeAnchors(
    params.session,
    params.profile,
    params.morningBootHours,
  );
  const nextFloor = params.pinnedDungeon?.floors.find((f) => !f.completed) ?? null;

  if (params.session.quality === 'PEAK') {
    return {
      headline: 'SYSTEM AWAKENED · PEAK VITALITY',
      recoveryTitle: 'Peak Recovery',
      recoveryDirective:
        'Full sleep target secured. Strike your hardest Dungeon Floor with a 50-minute Deep Raid right after Morning Boot.',
      recommendedRaidMinutes: 50,
      hydrationTargetMl: hydration.morningTargetMl,
      nextPrayerLabel: `${nextPrayer.nextPrayer} (${nextPrayer.timeLabel})`,
      primaryGateTitle: params.pinnedDungeon?.title ?? null,
      primaryFloorTitle: nextFloor?.title ?? null,
      anchors,
    };
  }

  if (params.session.quality === 'STEADY') {
    return {
      headline: 'SYSTEM AWAKENED · STEADY TEMPO',
      recoveryTitle: 'Steady Recovery',
      recoveryDirective:
        'Solid rest logged. Hydrate immediately, get outdoor sunlight, and build momentum with a focused 25-minute opening raid.',
      recommendedRaidMinutes: 25,
      hydrationTargetMl: hydration.morningTargetMl,
      nextPrayerLabel: `${nextPrayer.nextPrayer} (${nextPrayer.timeLabel})`,
      primaryGateTitle: params.pinnedDungeon?.title ?? null,
      primaryFloorTitle: nextFloor?.title ?? null,
      anchors,
    };
  }

  return {
    headline: 'SYSTEM AWAKENED · RECOVERY PROTOCOL',
    recoveryTitle: 'Sleep Debt Guard',
    recoveryDirective:
      'Short sleep detected. Prioritize electrolytes + morning light, delay caffeine 90m, and use crisp 25-minute blocks to protect your focus.',
    recommendedRaidMinutes: 25,
    hydrationTargetMl: hydration.morningTargetMl,
    nextPrayerLabel: `${nextPrayer.nextPrayer} (${nextPrayer.timeLabel})`,
    primaryGateTitle: params.pinnedDungeon?.title ?? null,
    primaryFloorTitle: nextFloor?.title ?? null,
    anchors,
  };
}
