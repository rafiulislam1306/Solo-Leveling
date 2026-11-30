import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Droplets,
  Flame,
  Lock,
  Moon,
  Plus,
  Shield,
  Sliders,
  Sparkles,
  Sunrise,
  Swords,
  Unlock,
} from 'lucide-react';
import {
  ActiveAppSession,
  ActiveTab,
  AdaptiveCoachState,
  CharacterStats,
  DailyCoachPlan,
  DailyCoreRecord,
  DungeonProject,
  EnergyMode,
  HunterProfile,
  IbadahRecord,
  ManagedApp,
  PenaltyZoneState,
  PrayerName,
  Quest,
  SleepWakeState,
  SpiralTrigger,
  StreakState,
  UserSettings,
} from '../types/system';
import { getHunterRank } from '../logic/systemEngine';
import { computeAdjustedHydrationPlan, computeBiologicalSchedule } from '../logic/profileEngine';
import { calculateDiscountedRewardCost } from '../logic/rankAndPerksEngine';
import { isExtendedLockoutActive } from '../logic/penaltyEngine';
import {
  CORE_PILLAR_META,
  countMandatoryCoreProgress,
  evaluateAppAccess,
  formatCountdownMMSS,
  getNextPrayerInfo,
  isCorePillarComplete,
  isCurfewWindowActive,
} from '../logic/systemOsEngine';
import {
  computeLiveWakeAnchors,
  formatTime12hFromMs,
  isMorningBootActiveWithWake,
} from '../logic/sleepWakeEngine';
import {
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemDivider,
  SystemProgressBar,
} from '../components/SystemComponents';
import { SettingsTab } from '../components/SettingsModal';
import { QuickCaptureTab } from '../components/QuickCaptureModal';
import { AdaptiveCoachCard } from '../components/AdaptiveCoachCard';
import { computeSleepWindowHours } from '../logic/adaptiveCoachEngine';

interface OsHomeScreenProps {
  stats: CharacterStats;
  profile: HunterProfile;
  ibadahToday: IbadahRecord;
  prayerTimes: Record<PrayerName, string>;
  dailyCoreToday: DailyCoreRecord;
  penaltyZone: PenaltyZoneState;
  managedApps: ManagedApp[];
  activeAppSessions: ActiveAppSession[];
  dungeons: DungeonProject[];
  quests: Quest[];
  streak: StreakState;
  settings: UserSettings;
  sleepWake: SleepWakeState;
  isDeepRaidActive: boolean;
  effectiveStoreDiscount: number;
  remainingFreeDistractionMinutes: number;
  onTogglePrayer: (prayer: PrayerName) => void;
  onQuickHydrate: (deltaMl: number) => void;
  onQuickVerifyCurfew: () => void;
  onToggleDungeonFloor: (dungeonId: string, floorId: string) => void;
  onStartDeepRaid: (durationMinutes: number, dungeon: DungeonProject | null) => void;
  onStartIntentionalSession: (app: ManagedApp, durationMinutes: number, purpose: string) => void;
  onDirectUnlockVaultApp: (app: ManagedApp) => boolean;
  onUseFreeDistractionMinutes: (minutes: number) => void;
  onEndAppSession: (sessionId: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenSettings: (section?: SettingsTab) => void;
  onOpenMorningBriefing: () => void;
  onQuickAddTask: (title: string) => void;
  onToggleQuest: (questId: number) => void;
  onReopenQuest: (questId: number) => void;
  onIncrementQuest: (questId: number, delta: number) => void;
  onOpenQuickCapture: (tab?: QuickCaptureTab, projectId?: string | null) => void;
  coach: AdaptiveCoachState;
  planToday: DailyCoachPlan;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  todayStr: string;
  onSetEnergyMode: (mode: EnergyMode) => void;
  onIncrementOutreach: (delta: number) => void;
  onUpdateMorningStep: (step: string) => void;
  onLockNightMission: (tomorrowStep: string) => void;
  onHonorSleepCutoff: () => void;
  onStartPlannedLeisure: (minutes: number) => void;
  onOpenPauseSpiral: () => void;
  onDismissWelcomeBack: (reason: SpiralTrigger | null, startTenMinRestart?: boolean) => void;
}

const RAID_DURATIONS = [10, 25, 50, 90] as const;
const INTENTIONAL_MINUTES = [5, 15, 30] as const;

export function OsHomeScreen({
  stats,
  profile,
  ibadahToday,
  prayerTimes,
  dailyCoreToday,
  penaltyZone,
  managedApps,
  activeAppSessions,
  dungeons,
  quests,
  streak,
  settings,
  sleepWake,
  isDeepRaidActive,
  effectiveStoreDiscount,
  remainingFreeDistractionMinutes,
  onTogglePrayer,
  onQuickHydrate,
  onQuickVerifyCurfew,
  onToggleDungeonFloor,
  onStartDeepRaid,
  onStartIntentionalSession,
  onDirectUnlockVaultApp,
  onUseFreeDistractionMinutes,
  onEndAppSession,
  onNavigateTab,
  onOpenSettings,
  onOpenMorningBriefing,
  onQuickAddTask,
  onToggleQuest,
  onReopenQuest,
  onIncrementQuest,
  onOpenQuickCapture,
  coach,
  planToday,
  dailyCoreByDate,
  todayStr,
  onSetEnergyMode,
  onIncrementOutreach,
  onUpdateMorningStep,
  onLockNightMission,
  onHonorSleepCutoff,
  onStartPlannedLeisure,
  onOpenPauseSpiral,
  onDismissWelcomeBack,
}: OsHomeScreenProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [raidDuration, setRaidDuration] = useState<number>(25);
  const [showVaultApps, setShowVaultApps] = useState<boolean>(false);
  const [homeTaskDraft, setHomeTaskDraft] = useState<string>('');

  // Interactive Launcher Modals
  const [launchedUtilityApp, setLaunchedUtilityApp] = useState<ManagedApp | null>(null);
  const [intentionalTarget, setIntentionalTarget] = useState<ManagedApp | null>(null);
  const [purposeInput, setPurposeInput] = useState<string>('');
  const [purposeMinutes, setPurposeMinutes] = useState<number>(15);
  const [vaultGateInfo, setVaultGateInfo] = useState<{
    app: ManagedApp;
    reason: string;
    hardBlocked: boolean;
  } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nowMs = now.getTime();
  const rank = getHunterRank(stats.level);
  const inGoldDebt = stats.gold < 0;
  const penaltyLockoutActive = isExtendedLockoutActive(penaltyZone);
  const effectiveScheduleProfile = useMemo(() => {
    if (settings.coachingMode !== 'ADAPTIVE_COACH') return profile;
    return {
      ...profile,
      bedtime: coach.mission.bedCutoff24,
      sleepHours: computeSleepWindowHours(coach.mission.bedCutoff24, coach.mission.wakeTarget24),
    };
  }, [settings.coachingMode, profile, coach.mission.bedCutoff24, coach.mission.wakeTarget24]);

  const bioSchedule = useMemo(
    () =>
      computeBiologicalSchedule(
        effectiveScheduleProfile.bedtime,
        effectiveScheduleProfile.sleepHours,
        penaltyLockoutActive,
      ),
    [effectiveScheduleProfile.bedtime, effectiveScheduleProfile.sleepHours, penaltyLockoutActive],
  );
  const hydrationPlan = useMemo(
    () => computeAdjustedHydrationPlan(profile.weightKg, profile.activityLevel, profile.climate),
    [profile.weightKg, profile.activityLevel, profile.climate],
  );
  const curfewActive = useMemo(
    () =>
      isCurfewWindowActive(
        effectiveScheduleProfile.bedtime,
        effectiveScheduleProfile.sleepHours,
        now,
      ),
    [effectiveScheduleProfile.bedtime, effectiveScheduleProfile.sleepHours, now],
  );
  const wakeAnchors = useMemo(
    () =>
      computeLiveWakeAnchors(
        sleepWake.todaySession,
        effectiveScheduleProfile,
        bioSchedule.morningBootHours,
      ),
    [sleepWake.todaySession, effectiveScheduleProfile, bioSchedule.morningBootHours],
  );
  const morningBootActive = useMemo(
    () =>
      isMorningBootActiveWithWake(
        sleepWake.todaySession,
        profile,
        bioSchedule.morningBootHours,
        dailyCoreToday.f2Completed,
        now,
      ),
    [
      sleepWake.todaySession,
      profile,
      bioSchedule.morningBootHours,
      dailyCoreToday.f2Completed,
      now,
    ],
  );

  const nextPrayer = useMemo(
    () => getNextPrayerInfo(prayerTimes, ibadahToday, now),
    [prayerTimes, ibadahToday, now],
  );

  const coreProgress = useMemo(
    () => countMandatoryCoreProgress(dailyCoreToday, profile, settings.mandatoryCoreIds),
    [dailyCoreToday, profile, settings.mandatoryCoreIds],
  );

  const pinnedDungeon = useMemo(() => {
    const activeDungeons = dungeons.filter((d) => !d.isCleared);
    return activeDungeons.find((d) => d.isPinned) ?? activeDungeons[0] ?? null;
  }, [dungeons]);

  const nextPinnedFloor = useMemo(
    () => pinnedDungeon?.floors.find((f) => !f.completed) ?? null,
    [pinnedDungeon],
  );

  const liveSessions = useMemo(
    () => activeAppSessions.filter((s) => s.expiresAt > nowMs),
    [activeAppSessions, nowMs],
  );

  const essentialApps = useMemo(
    () => managedApps.filter((a) => a.tier === 'ESSENTIAL'),
    [managedApps],
  );
  const intentionalApps = useMemo(
    () => managedApps.filter((a) => a.tier === 'INTENTIONAL'),
    [managedApps],
  );
  const vaultApps = useMemo(
    () => managedApps.filter((a) => a.tier === 'VAULT'),
    [managedApps],
  );

  const clockString = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const dateString = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const formatMinutesUntil = (mins: number): string => {
    if (mins <= 0) return 'Now';
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return hrs > 0 ? `in ${hrs}h ${rem}m` : `in ${rem}m`;
  };

  const handleTapApp = (app: ManagedApp) => {
    const decision = evaluateAppAccess(app, {
      activeSessions: liveSessions,
      isDeepRaidActive,
      isMorningBootActive: morningBootActive,
      isCurfewActive: curfewActive,
      isGoldFrozen: stats.isGoldFrozen,
      inGoldDebt,
      nowMs,
    });

    if (decision.status === 'OPEN' || decision.status === 'PASS_ACTIVE') {
      setLaunchedUtilityApp(app);
      return;
    }

    if (decision.status === 'NEEDS_PURPOSE') {
      setIntentionalTarget(app);
      setPurposeInput('');
      setPurposeMinutes(15);
      return;
    }

    setVaultGateInfo({
      app,
      reason: decision.reason,
      hardBlocked: decision.status === 'HARD_BLOCKED',
    });
  };

  const handleConfirmIntentional = (event: React.FormEvent) => {
    event.preventDefault();
    if (!intentionalTarget) return;
    const cleanPurpose = purposeInput.trim() || `Focused ${intentionalTarget.name} check`;
    onStartIntentionalSession(intentionalTarget, purposeMinutes, cleanPurpose);
    const launched = intentionalTarget;
    setIntentionalTarget(null);
    setLaunchedUtilityApp(launched);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Minimalist OS Clock + Next Prayer Command Header */}
      <section className="rpg-panel rpg-panel-cyan rpg-hero-frame rounded-xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#67E8F9]">
              HUNTER&apos;S SYSTEM OS · {dateString}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="tabular-num font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
                {clockString}
              </h1>
              <span className="text-xs font-medium text-[#9FB0C2]">
                {profile.hunterName} · <strong className="text-[#67E8F9]">{rank}</strong> · Lv.{' '}
                <strong className="tabular-num text-white">{stats.level}</strong>
              </span>
            </div>
          </div>

          {/* Compact Telemetry Readout */}
          <div className="flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-3.5 text-xs md:border-t-0 md:pt-0">
            <div className="flex items-center gap-1.5 text-[#9FB0C2]">
              <Flame className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
              <span className="tabular-num font-semibold text-white">
                {streak.currentStreak}d Streak
              </span>
            </div>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <div className="flex items-center gap-1.5">
              <Coins
                className={`h-4 w-4 ${inGoldDebt ? 'text-[#EF4444]' : 'text-[#EAB308]'}`}
                aria-hidden="true"
              />
              <span
                className={`tabular-num font-semibold ${
                  inGoldDebt ? 'text-[#FCA5A5]' : 'text-[#FDE047]'
                }`}
              >
                {stats.gold} G
              </span>
            </div>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => onOpenSettings('APPS')}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#9FB0C2] transition-colors hover:text-white"
            >
              <Sliders className="h-3.5 w-3.5 text-[#67E8F9]" aria-hidden="true" />
              <span>App Tiers</span>
            </button>
          </div>
        </div>

        {settings.ibadahEnabled && (
          <>
            <SystemDivider glowTone="cyan" className="my-4" />

            {/* Layer 0 Next Prayer Countdown Bar (1-Tap Log) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Moon className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
                <div className="text-xs">
                  <p className="font-semibold text-white">
                    Next Prayer:{' '}
                    <span className="text-[#FDE047]">
                      {nextPrayer.nextPrayer} ({nextPrayer.timeLabel})
                    </span>
                  </p>
                  <p className="tabular-num mt-0.5 text-[#9FB0C2]">
                    {formatMinutesUntil(nextPrayer.minutesUntil)} ·{' '}
                    {nextPrayer.allCompletedToday
                      ? 'All 5/5 prayers secured today'
                      : stats.ibadahDebt > 0
                        ? `${stats.ibadahDebt} Qada pending`
                        : 'Layer 0 Ibadah Active'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!nextPrayer.isCurrentPrayerLogged ? (
                  <SystemButton
                    glowTone="gold"
                    onClick={() => onTogglePrayer(nextPrayer.nextPrayer)}
                    className="min-h-[36px] px-3 py-1.5"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Log {nextPrayer.nextPrayer}</span>
                  </SystemButton>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{nextPrayer.nextPrayer} Logged</span>
                  </span>
                )}
              </div>
            </div>
          </>
        )}

        {/* Automatic Sleep & Wake Synchronization Strip */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.07] pt-3.5 text-xs">
          <div className="flex items-center gap-2.5">
            <Sunrise className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            {sleepWake.todaySession ? (
              <div>
                <p className="font-semibold text-white">
                  Slept{' '}
                  <span className="tabular-num text-[#CBD5E1]">
                    {formatTime12hFromMs(sleepWake.todaySession.sleptAtMs)}
                  </span>{' '}
                  → Woke{' '}
                  <span className="tabular-num text-[#67E8F9]">
                    {formatTime12hFromMs(sleepWake.todaySession.wokeAtMs)}
                  </span>
                </p>
                <p className="tabular-num mt-0.5 text-[11px] text-[#9FB0C2]">
                  {sleepWake.todaySession.durationHours}h rest ·{' '}
                  {sleepWake.todaySession.quality === 'PEAK'
                    ? 'Peak Recovery'
                    : sleepWake.todaySession.quality === 'STEADY'
                      ? 'Steady Tempo'
                      : 'Recovery Protocol'}{' '}
                  · {sleepWake.todaySession.source === 'AUTO_INACTIVITY' ? 'Auto-Detected' : 'Calibrated'}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-semibold text-white">
                  {sleepWake.autoDetectEnabled
                    ? 'Sleep & Wake Auto-Detect Armed'
                    : 'Sleep Auto-Detect Paused'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#9FB0C2]">
                  {sleepWake.autoDetectEnabled
                    ? `Tracks overnight rest automatically · Anchors Morning Boot & Caffeine (${wakeAnchors.caffeineUnlockLabel})`
                    : 'Enable in Settings → Core Rules to wake the System with you automatically'}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenMorningBriefing}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#22D3EE]/35 bg-[#102230] px-3 py-1.5 text-[11px] font-semibold text-[#67E8F9] transition-colors hover:border-[#22D3EE]/75 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Morning Briefing</span>
          </button>
        </div>
      </section>

      {/* Adaptive Coach Command Hub (Default Mode) */}
      {settings.coachingMode === 'ADAPTIVE_COACH' && (
        <AdaptiveCoachCard
          coach={coach}
          planToday={planToday}
          dailyCoreToday={dailyCoreToday}
          dailyCoreByDate={dailyCoreByDate}
          todayStr={todayStr}
          nextProjectFloorTitle={nextPinnedFloor?.title ?? null}
          onSetEnergyMode={onSetEnergyMode}
          onIncrementOutreach={onIncrementOutreach}
          onUpdateMorningStep={onUpdateMorningStep}
          onLockNightMission={onLockNightMission}
          onHonorSleepCutoff={onHonorSleepCutoff}
          onStartPlannedLeisure={onStartPlannedLeisure}
          onStartQuickStrike={(mins) => onStartDeepRaid(mins, pinnedDungeon)}
          onOpenPauseSpiral={onOpenPauseSpiral}
          onEditMission={() => onOpenQuickCapture('MISSION')}
          onDismissWelcomeBack={onDismissWelcomeBack}
        />
      )}

      {/* Active Mode / Lock / Live App Session Banners */}
      {((settings.coachingMode === 'STRICT_SYSTEM' && penaltyZone.isActive) ||
        curfewActive ||
        morningBootActive ||
        liveSessions.length > 0) && (
        <div className="flex flex-col gap-3">
          {settings.coachingMode === 'STRICT_SYSTEM' && penaltyZone.isActive && (
            <div className="rpg-panel rpg-panel-red flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3.5">
              <div className="flex items-center gap-2.5 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#FCA5A5]">Penalty Zone Active</p>
                  <p className="text-[#9FB0C2]">
                    Clear your Survival Quest or deploy Iron Will to restore full access.
                  </p>
                </div>
              </div>
              <SystemButton
                glowTone="red"
                variant="solid"
                onClick={() => onNavigateTab(ActiveTab.QUESTS)}
                className="min-h-[36px] px-3 py-1.5"
              >
                Open Quests
              </SystemButton>
            </div>
          )}

          {morningBootActive && (
            <div className="rpg-panel rpg-panel-cyan flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Shield className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                <p className="text-[#67E8F9]">
                  <strong>Morning Boot Sanctuary Active</strong> · Tier 3 Dopamine Vault sealed
                  until {wakeAnchors.morningBootEndLabel} or Morning Boot cleared.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(ActiveTab.QUESTS)}
                className="cursor-pointer font-semibold text-white underline underline-offset-4"
              >
                Open HUD
              </button>
            </div>
          )}

          {curfewActive && (
            <div className="rpg-panel rpg-panel-gold flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs">
              <Shield className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
              <p className="text-[#FDE047]">
                <strong>Night Shutdown Curfew Active</strong> · Tier 3 Dopamine Vault apps are
                sealed until wake-up.
              </p>
            </div>
          )}

          {liveSessions.map((session) => {
            const remSec = Math.max(0, Math.floor((session.expiresAt - nowMs) / 1000));
            return (
              <div
                key={session.id}
                className="rpg-panel rpg-panel-green flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3"
              >
                <div className="flex items-center gap-2.5 text-xs">
                  <Clock className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#6EE7B7]">
                      {session.kind === 'GOLD_PASS'
                        ? `Gold Pass Active · ${session.appName}`
                        : session.kind === 'FREE_LEISURE'
                          ? `Planned Leisure Active · ${session.appName}`
                          : `Intentional Timebox · ${session.appName}`}
                    </p>
                    <p className="mt-0.5 text-[#9FB0C2]">
                      {session.purpose} ·{' '}
                      <strong className="tabular-num text-white">
                        {formatCountdownMMSS(remSec)} left
                      </strong>
                    </p>
                  </div>
                </div>
                <SystemButton
                  glowTone="gray"
                  onClick={() => onEndAppSession(session.id)}
                  className="min-h-[34px] px-3 py-1"
                >
                  End Pass
                </SystemButton>
              </div>
            );
          })}
        </div>
      )}

      {/* Main 2-Column Launcher Grid: Left (Tasks + Pinned Project + Core) · Right (3-Tier Phone Launcher) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left (5/12): Today's Tasks + Pinned Project + Core Discipline */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Today's Tasks & Instant Quick Capture */}
          <SystemCard glowTone="cyan">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                  Self-Service Capture
                </p>
                <h2 className="font-display mt-0.5 text-lg font-bold text-white">
                  Today&apos;s Tasks
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenQuickCapture('TASK')}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#22D3EE]/35 bg-[#102534] px-2 py-1 text-[11px] font-semibold text-[#67E8F9] hover:border-[#22D3EE]/70 hover:text-white"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>Options</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQuickCapture('PROJECT')}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/12 bg-[#0C141F] px-2 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-white/30 hover:text-white"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>Project</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = homeTaskDraft.trim();
                if (!cleaned) return;
                onQuickAddTask(cleaned);
                setHomeTaskDraft('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                aria-label="Quick add a task from Home"
                value={homeTaskDraft}
                onChange={(e) => setHomeTaskDraft(e.target.value)}
                placeholder="Add a task and press Enter..."
                className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
              <SystemButton
                type="submit"
                glowTone="cyan"
                variant="solid"
                disabled={homeTaskDraft.trim().length === 0}
                className="min-h-[36px] px-3 py-1.5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </SystemButton>
            </form>

            {quests.length === 0 ? (
              <p className="mt-3 rounded-lg border border-white/[0.06] bg-[#0A111A] px-3 py-2.5 text-xs text-[#9FB0C2]">
                No tasks queued yet. Type any to-do above or tap <strong>+ Project</strong> to
                start a new project anytime.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-white/[0.06] rounded-lg border border-white/[0.07] bg-[#0A111A] px-3">
                {[...quests]
                  .sort((a, b) => Number(a.isCompleted) - Number(b.isCompleted))
                  .slice(0, 6)
                  .map((q) => (
                    <li key={q.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          q.isCompleted
                            ? onReopenQuest(q.id)
                            : q.isCounter
                              ? onIncrementQuest(q.id, 1)
                              : onToggleQuest(q.id)
                        }
                        aria-label={
                          q.isCompleted
                            ? `Reopen task ${q.name}`
                            : q.isCounter
                              ? `Log +1 on ${q.name}`
                              : `Complete task ${q.name}`
                        }
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            q.isCompleted
                              ? 'border-[#10B981] bg-[#10B981] text-[#04140E]'
                              : 'border-[#546E88] bg-[#070C13]'
                          }`}
                        >
                          {q.isCompleted && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                        <span
                          className={`truncate ${
                            q.isCompleted ? 'text-[#677B8E] line-through' : 'font-medium text-[#E6EEF5]'
                          }`}
                        >
                          {q.name}
                        </span>
                      </button>

                      {q.isCounter && !q.isCompleted ? (
                        <button
                          type="button"
                          onClick={() => onIncrementQuest(q.id, 1)}
                          className="tabular-num shrink-0 cursor-pointer rounded border border-[#22D3EE]/40 bg-[#122637] px-2 py-0.5 text-[11px] font-semibold text-[#67E8F9] hover:text-white"
                        >
                          {q.currentValue}/{q.targetValue} +1
                        </button>
                      ) : (
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#677B8E]">
                          {q.cadence === 'ONCE' ? 'Once' : q.cadence === 'WEEKLY' ? 'Weekly' : 'Daily'}
                        </span>
                      )}
                    </li>
                  ))}
              </ul>
            )}

            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="tabular-num inline-flex items-center gap-1 text-[11px] text-[#9FB0C2]">
                <CheckSquare className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                <span>
                  {quests.filter((q) => !q.isCompleted).length} open ·{' '}
                  {quests.filter((q) => q.isCompleted).length} done
                </span>
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab(ActiveTab.QUESTS)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold text-[#67E8F9] hover:text-white"
              >
                <span>Manage All</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </SystemCard>

          {/* Today's Core Non-Negotiables Summary */}
          <SystemCard glowTone={coreProgress.done === coreProgress.total ? 'green' : 'cyan'}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                  Daily Mandate
                </p>
                <h2 className="font-display mt-0.5 text-lg font-bold text-white">
                  Core Discipline
                </h2>
              </div>
              <span
                className={`tabular-num font-display text-2xl font-bold ${
                  coreProgress.done === coreProgress.total ? 'text-[#34D399]' : 'text-[#67E8F9]'
                }`}
              >
                {coreProgress.done}/{coreProgress.total}
              </span>
            </div>

            <div className="mt-3">
              <SystemProgressBar
                progress={coreProgress.total > 0 ? coreProgress.done / coreProgress.total : 0}
                barTone={coreProgress.done === coreProgress.total ? 'green' : 'cyan'}
                label="Mandatory daily core progress"
              />
            </div>

            {/* Actionable 1-Glance Core Checklist */}
            <ul className="mt-3.5 divide-y divide-white/[0.06] rounded-lg border border-white/[0.07] bg-[#0A111A] px-3">
              {settings.mandatoryCoreIds.map((pillarId) => {
                const meta = CORE_PILLAR_META.find((m) => m.id === pillarId);
                if (!meta) return null;
                const done = isCorePillarComplete(pillarId, dailyCoreToday, profile);
                return (
                  <li
                    key={pillarId}
                    className="flex items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-[#10B981] bg-[#10B981] text-[#04140E]'
                            : 'border-[#546E88] bg-[#070C13]'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                      <span
                        className={`truncate ${
                          done ? 'text-[#677B8E] line-through' : 'font-medium text-[#E6EEF5]'
                        }`}
                      >
                        {meta.shortName}
                      </span>
                    </div>

                    {done ? (
                      <span className="shrink-0 text-[11px] font-semibold text-[#34D399]">
                        Secured
                      </span>
                    ) : pillarId === 'HYDRATION' ? (
                      <button
                        type="button"
                        onClick={() => onQuickHydrate(250)}
                        aria-label="Quick add 250 ml water"
                        className="tabular-num inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#22D3EE]/35 bg-[#122637] px-2 py-1 text-[11px] font-semibold text-[#67E8F9] hover:border-[#22D3EE]/70 hover:text-white"
                      >
                        <Droplets className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {dailyCoreToday.c2WaterMl}/{hydrationPlan.morningTargetMl} +250ml
                        </span>
                      </button>
                    ) : pillarId === 'CURFEW' ? (
                      <button
                        type="button"
                        onClick={onQuickVerifyCurfew}
                        className="shrink-0 cursor-pointer rounded-md border border-[#EAB308]/35 bg-[#251D0C] px-2 py-1 text-[11px] font-semibold text-[#FDE047] hover:border-[#EAB308]/70 hover:text-white"
                      >
                        Verify Curfew
                      </button>
                    ) : pillarId === 'FOCUS' ? (
                      <button
                        type="button"
                        onClick={() => onStartDeepRaid(raidDuration, pinnedDungeon)}
                        className="shrink-0 cursor-pointer rounded-md border border-[#22D3EE]/35 bg-[#122637] px-2 py-1 text-[11px] font-semibold text-[#67E8F9] hover:border-[#22D3EE]/70 hover:text-white"
                      >
                        Start {raidDuration}m
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigateTab(ActiveTab.QUESTS)}
                        className="shrink-0 cursor-pointer text-[11px] font-semibold text-[#67E8F9] hover:text-white"
                      >
                        Open →
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-3.5 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => onOpenSettings('RULES')}
                className="cursor-pointer text-[11px] font-medium text-[#9FB0C2] hover:text-white"
              >
                Customize Core ({coreProgress.total})
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab(ActiveTab.QUESTS)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-semibold text-[#67E8F9] hover:text-white"
              >
                <span>Quest Board</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </SystemCard>

          {/* Pinned Dungeon (Real-Life Project) + Flexible Deep Raid Launcher */}
          <SystemCard glowTone="cyan">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                  {pinnedDungeon ? `Active Gate · ${pinnedDungeon.rank}` : 'Focus Launchpad'}
                </p>
                <h2 className="font-display mt-0.5 truncate text-lg font-bold text-white">
                  {pinnedDungeon ? pinnedDungeon.title : 'Solo Deep Focus Raid'}
                </h2>
              </div>
              <Swords className="mt-1 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            </div>

            {pinnedDungeon && (
              <div className="mt-3 flex flex-col gap-2.5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs text-[#9FB0C2]">
                    <span>
                      Floors Cleared:{' '}
                      <strong className="tabular-num text-white">
                        {pinnedDungeon.floors.filter((f) => f.completed).length}/
                        {pinnedDungeon.floors.length}
                      </strong>
                    </span>
                    <span className="tabular-num text-[#67E8F9]">
                      {pinnedDungeon.focusedMinutesTotal}m focused
                    </span>
                  </div>
                  <SystemProgressBar
                    progress={
                      pinnedDungeon.floors.length > 0
                        ? pinnedDungeon.floors.filter((f) => f.completed).length /
                          pinnedDungeon.floors.length
                        : 0
                    }
                    barTone="cyan"
                    label="Pinned dungeon progress"
                  />
                </div>

                {nextPinnedFloor && (
                  <button
                    type="button"
                    onClick={() => onToggleDungeonFloor(pinnedDungeon.id, nextPinnedFloor.id)}
                    className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg border border-white/[0.08] bg-[#0A111A] px-3 py-2 text-left text-xs transition-colors hover:border-[#22D3EE]/50"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#546E88] bg-[#070C13]" />
                    <span className="min-w-0 flex-1 text-[#E6EEF5]">
                      <span className="mr-1 font-semibold text-[#67E8F9]">Next Floor:</span>
                      {nextPinnedFloor.title}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Flexible 10m Quick-Strike / 25m / 50m / 90m Raid Selector */}
            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {RAID_DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setRaidDuration(mins)}
                  className={`tabular-num cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors ${
                    raidDuration === mins
                      ? 'border-[#22D3EE]/70 bg-[#153142] text-[#67E8F9]'
                      : 'border-white/[0.08] bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <SystemButton
                glowTone="cyan"
                variant="solid"
                onClick={() => onStartDeepRaid(raidDuration, pinnedDungeon)}
                className="flex-1"
              >
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enter {raidDuration}m Deep Raid</span>
              </SystemButton>
              <SystemButton
                glowTone="gray"
                onClick={() => onNavigateTab(ActiveTab.DUNGEONS)}
              >
                Gates
              </SystemButton>
            </div>
          </SystemCard>
        </div>

        {/* Right (7/12): 3-Tier Distraction-Free System OS App Launcher */}
        <SystemCard glowTone="gray" className="lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                System OS Launcher
              </p>
              <h2 className="font-display mt-0.5 text-lg font-bold text-white">
                Intentional App Dock
              </h2>
              <p className="mt-0.5 text-xs text-[#9FB0C2]">
                Zero notification badges. Every app follows your 3-tier discipline firewall.
              </p>
            </div>
          </div>

          <SystemDivider glowTone="gray" className="my-4" />

          {/* Tier 1: Essential Tools (1-Tap Instant) */}
          <div>
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Tier 1 · Essential Utilities</span>
              <span className="text-[11px] text-[#34D399]">Instant 1-Tap</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {essentialApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleTapApp(app)}
                  className="rpg-stat-plate flex min-h-[48px] cursor-pointer flex-col items-start justify-center rounded-lg px-3.5 py-2.5 text-left transition-colors hover:border-[#22D3EE]/55"
                >
                  <span className="text-sm font-semibold text-white">{app.name}</span>
                  <span className="text-[11px] text-[#9FB0C2]">{app.category}</span>
                </button>
              ))}
            </div>
          </div>

          <SystemDivider glowTone="gray" className="my-4" />

          {/* Tier 2: Intentional Work & Comms (2-Sec Purpose + Timebox, 0 Gold) */}
          <div>
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#67E8F9]">Tier 2 · Intentional Work</span>
              <span className="text-[11px] text-[#9FB0C2]">2-Sec Purpose · 0 G</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {intentionalApps.map((app) => {
                const activePass = liveSessions.find((s) => s.appId === app.id);
                const remSec = activePass
                  ? Math.max(0, Math.floor((activePass.expiresAt - nowMs) / 1000))
                  : 0;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => handleTapApp(app)}
                    className={`flex min-h-[48px] cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      activePass
                        ? 'border-[#10B981]/50 bg-[#0E221D] text-white'
                        : 'border-[#506E8A]/35 bg-[#101924] text-[#E6EEF5] hover:border-[#22D3EE]/60'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{app.name}</p>
                      <p className="text-[11px] text-[#9FB0C2]">
                        {activePass ? activePass.purpose : app.category}
                      </p>
                    </div>
                    <span
                      className={`tabular-num text-xs font-semibold ${
                        activePass ? 'text-[#34D399]' : 'text-[#67E8F9]'
                      }`}
                    >
                      {activePass ? formatCountdownMMSS(remSec) : 'Timebox'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <SystemDivider glowTone="gray" className="my-4" />

          {/* Tier 3: Dopamine Vault (Hidden by Default, Gold-Gated) */}
          <div>
            <button
              type="button"
              onClick={() => setShowVaultApps((prev) => !prev)}
              aria-expanded={showVaultApps}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#EAB308]/25 bg-[#19150B] px-3.5 py-2.5 text-left transition-colors hover:border-[#EAB308]/55"
            >
              <div className="flex items-center gap-2 text-xs">
                <Lock className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
                <span className="font-semibold text-[#FDE047]">
                  Tier 3 · Dopamine Vault ({vaultApps.length} Sealed)
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#9FB0C2]">
                <span>{showVaultApps ? 'Hide' : 'Inspect'}</span>
                {showVaultApps ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
            </button>

            {showVaultApps && (
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {vaultApps.map((app) => {
                  const activePass = liveSessions.find(
                    (s) => s.appId === app.id || s.appId === 'ALL_VAULT',
                  );
                  const remSec = activePass
                    ? Math.max(0, Math.floor((activePass.expiresAt - nowMs) / 1000))
                    : 0;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleTapApp(app)}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2 text-left transition-colors ${
                        activePass
                          ? 'border-[#10B981]/50 bg-[#0E221D]'
                          : 'border-white/[0.08] bg-[#0B1018] hover:border-[#EAB308]/45'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {activePass ? (
                          <Unlock className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#677B8E]" aria-hidden="true" />
                        )}
                        <div>
                          <p className="text-xs font-semibold text-white">{app.name}</p>
                          <p className="text-[11px] text-[#677B8E]">{app.category}</p>
                        </div>
                      </div>
                      <span
                        className={`tabular-num text-xs font-semibold ${
                          activePass ? 'text-[#34D399]' : 'text-[#EAB308]'
                        }`}
                      >
                        {activePass
                          ? formatCountdownMMSS(remSec)
                          : `${app.passCostGold ?? 40} G`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </SystemCard>
      </div>

      {/* Tier 2 Intentional 2-Second Purpose & Timebox Modal */}
      {intentionalTarget && (
        <SystemDialog
          title={`Open ${intentionalTarget.name}`}
          subtitle="Tier 2 Intentional Gate · State your purpose & timebox (0 Gold)"
          onDismiss={() => setIntentionalTarget(null)}
        >
          <form onSubmit={handleConfirmIntentional} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="intentional-purpose" className="text-xs font-medium text-[#CBD5E1]">
                What is your exact purpose?
              </label>
              <input
                id="intentional-purpose"
                type="text"
                autoFocus
                value={purposeInput}
                onChange={(e) => setPurposeInput(e.target.value)}
                placeholder={`e.g., Reply to client message on ${intentionalTarget.name}`}
                className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[#CBD5E1]">Timebox Duration</p>
              <div className="grid grid-cols-3 gap-2">
                {INTENTIONAL_MINUTES.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setPurposeMinutes(mins)}
                    className={`tabular-num cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors ${
                      purposeMinutes === mins
                        ? 'border-[#22D3EE]/70 bg-[#153142] text-[#67E8F9]'
                        : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-1 flex justify-end gap-2">
              <SystemButton glowTone="gray" onClick={() => setIntentionalTarget(null)}>
                Cancel
              </SystemButton>
              <SystemButton type="submit" glowTone="cyan" variant="solid">
                Open for {purposeMinutes}m
              </SystemButton>
            </div>
          </form>
        </SystemDialog>
      )}

      {/* Tier 3 Dopamine Vault Gate Modal (with 1-Tap Direct Gold / SEN Pass Unlock) */}
      {vaultGateInfo && (() => {
        const baseCost = vaultGateInfo.app.passCostGold ?? 40;
        const discountedCost = calculateDiscountedRewardCost(baseCost, effectiveStoreDiscount);
        const passMin = vaultGateInfo.app.passDurationMinutes ?? 30;
        const canAffordNow = !vaultGateInfo.hardBlocked && stats.gold >= discountedCost;
        const canUseFreeSen = !vaultGateInfo.hardBlocked && remainingFreeDistractionMinutes > 0;
        return (
          <SystemDialog
            title={`${vaultGateInfo.app.name} Sealed`}
            subtitle="Tier 3 Dopamine Vault Firewall"
            onDismiss={() => setVaultGateInfo(null)}
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-3 rounded-lg border border-[#EAB308]/35 bg-[#1D1709] p-4 text-xs">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#FDE047]">Access Blocked by System OS</p>
                  <p className="mt-1 leading-relaxed text-[#CBD5E1]">{vaultGateInfo.reason}</p>
                </div>
              </div>

              {!vaultGateInfo.hardBlocked && (
                <div className="flex flex-col gap-2.5 rounded-lg border border-white/[0.08] bg-[#0B121C] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#9FB0C2]">Your Gold Balance</span>
                    <span className="tabular-num font-bold text-[#FDE047]">{stats.gold} G</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#9FB0C2]">
                      {passMin}m Unlock Pass
                      {effectiveStoreDiscount > 0 ? ` (-${effectiveStoreDiscount}% Tax)` : ''}
                    </span>
                    <span className="tabular-num font-bold text-white">
                      {discountedCost} G
                      {discountedCost < baseCost && (
                        <span className="ml-1.5 text-[11px] font-normal text-[#677B8E] line-through">
                          {baseCost} G
                        </span>
                      )}
                    </span>
                  </div>

                  <SystemButton
                    glowTone="gold"
                    variant={canAffordNow ? 'solid' : 'subtle'}
                    disabled={!canAffordNow}
                    onClick={() => {
                      const app = vaultGateInfo.app;
                      const ok = onDirectUnlockVaultApp(app);
                      if (ok) {
                        setVaultGateInfo(null);
                        setLaunchedUtilityApp(app);
                      }
                    }}
                    className="mt-1 w-full"
                  >
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {canAffordNow
                        ? `Unlock ${vaultGateInfo.app.name} for ${passMin}m (${discountedCost} G)`
                        : `Need ${Math.max(0, discountedCost - stats.gold)} More Gold`}
                    </span>
                  </SystemButton>

                  {canUseFreeSen && (
                    <SystemButton
                      glowTone="cyan"
                      onClick={() => {
                        const mins = Math.min(5, remainingFreeDistractionMinutes);
                        const app = vaultGateInfo.app;
                        onUseFreeDistractionMinutes(mins);
                        setVaultGateInfo(null);
                        setLaunchedUtilityApp(app);
                      }}
                      className="w-full"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Use {Math.min(5, remainingFreeDistractionMinutes)}m SEN Free Shield</span>
                    </SystemButton>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <SystemButton glowTone="gray" onClick={() => setVaultGateInfo(null)}>
                  Stay Focused
                </SystemButton>
                {!vaultGateInfo.hardBlocked && (
                  <SystemButton
                    glowTone="gold"
                    onClick={() => {
                      setVaultGateInfo(null);
                      onNavigateTab(ActiveTab.SHOP);
                    }}
                  >
                    Open System Shop
                  </SystemButton>
                )}
              </div>
            </div>
          </SystemDialog>
        );
      })()}

      {/* Clean Distraction-Free App Launch Confirmation Dialog (Web Preview OS Simulation) */}
      {launchedUtilityApp && (
        <SystemDialog
          title={`${launchedUtilityApp.name} Launched`}
          subtitle={`${launchedUtilityApp.tier === 'ESSENTIAL' ? 'Tier 1 Essential Utility' : launchedUtilityApp.tier === 'INTENTIONAL' ? 'Tier 2 Intentional Session Active' : 'Tier 3 Gold Pass Active'}`}
          onDismiss={() => setLaunchedUtilityApp(null)}
        >
          <div className="flex flex-col gap-4 text-xs text-[#9FB0C2]">
            <p className="leading-relaxed">
              In the native Android System OS Launcher (Phase 2), tapping{' '}
              <strong className="text-white">{launchedUtilityApp.name}</strong> opens the real app
              directly while keeping all distractions silenced in the background.
            </p>
            <div className="flex justify-end">
              <SystemButton
                glowTone="cyan"
                variant="solid"
                onClick={() => setLaunchedUtilityApp(null)}
              >
                Return to System OS
              </SystemButton>
            </div>
          </div>
        </SystemDialog>
      )}
    </div>
  );
}
