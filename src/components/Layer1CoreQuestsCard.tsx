import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Moon,
  Power,
  Shield,
  Sun,
  Sunset,
  Swords,
} from 'lucide-react';
import {
  CorePillarId,
  DailyCoreRecord,
  DailyPillar,
  HunterProfile,
  RaidBailoutEntry,
  SkyCondition,
  StepProgressionState,
} from '../types/system';
import {
  DAILY_CORE_CONSTANTS,
  SKY_CONDITION_LABELS,
  calculateDeepRaidGold,
  getCaffeineBufferStatus,
  getCalisthenicsRoutine,
  getSunlightTargetMinutes,
  isSedentaryAlertActive,
} from '../logic/dailyCoreEngine';
import { computeAdjustedHydrationPlan, computeBiologicalSchedule } from '../logic/profileEngine';
import {
  countMandatoryCoreProgress,
  formatCountdownMMSS,
  getRemainingSecondsFromTimer,
} from '../logic/systemOsEngine';
import {
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemDivider,
  SystemProgressBar,
} from './SystemComponents';
import { CalisthenicsGuideModal } from './CalisthenicsGuideModal';
import { MorningBootOverlay } from './MorningBootOverlay';

interface Layer1CoreQuestsCardProps {
  record: DailyCoreRecord;
  profile: HunterProfile;
  strStat: number;
  intFocusMultiplier: number;
  calisthenicsRestSeconds: number;
  goldRushActive: boolean;
  mandatoryCoreIds: CorePillarId[];
  stepProgression: StepProgressionState;
  raidBailouts: RaidBailoutEntry[];
  isPenaltyExtendedLockout: boolean;
  sunlightTimer: { startedAt: number; durationSeconds: number } | null;
  onSetSkyCondition: (sky: SkyCondition) => void;
  onStartSunlightTimer: (durationSeconds: number) => void;
  onCancelSunlightTimer: () => void;
  onCompleteSunlight: () => void;
  onLogHydration: (deltaMl: number, markMineralSalt?: boolean) => void;
  onLogEarlyCaffeine: (timeLabel: string) => void;
  onCompleteCaffeineBuffer: () => void;
  onCompleteCalisthenics: () => void;
  onLogSteps: (deltaSteps: number) => void;
  onStartDeepRaid: (durationMinutes: number) => void;
  onCompleteMorningBoot: () => void;
  onToggleAmberMode: (active: boolean) => void;
  onCompleteWarmLight: () => void;
  onCompleteSleepWindow: (sleepHours: number) => void;
  onToggleGrayscaleMode: (active: boolean) => void;
  onCompleteShutdownCurfew: () => void;
  onFinalizeDailyCoreDay: () => void;
}

const PILLAR_LABELS: Record<DailyPillar, string> = {
  CIRCADIAN: 'Circadian',
  PHYSICAL: 'Physical',
  COGNITIVE: 'Focus',
  RECOVERY: 'Recovery',
};

const RAID_DURATIONS = [25, 50, 90] as const;

export function Layer1CoreQuestsCard({
  record,
  profile,
  strStat,
  intFocusMultiplier,
  calisthenicsRestSeconds,
  goldRushActive,
  mandatoryCoreIds,
  stepProgression,
  raidBailouts,
  isPenaltyExtendedLockout,
  sunlightTimer,
  onSetSkyCondition,
  onStartSunlightTimer,
  onCancelSunlightTimer,
  onCompleteSunlight,
  onLogHydration,
  onLogEarlyCaffeine,
  onCompleteCaffeineBuffer,
  onCompleteCalisthenics,
  onLogSteps,
  onStartDeepRaid,
  onCompleteMorningBoot,
  onToggleAmberMode,
  onCompleteWarmLight,
  onCompleteSleepWindow,
  onToggleGrayscaleMode,
  onCompleteShutdownCurfew,
  onFinalizeDailyCoreDay,
}: Layer1CoreQuestsCardProps) {
  const [activePillar, setActivePillar] = useState<DailyPillar>('PHYSICAL');
  const [now, setNow] = useState<Date>(() => new Date());
  const [sunAutoCompleted, setSunAutoCompleted] = useState(false);

  const [showEarlyCaffeineDialog, setShowEarlyCaffeineDialog] = useState(false);
  const [showCalisthenicsModal, setShowCalisthenicsModal] = useState(false);
  const [customStepsInput, setCustomStepsInput] = useState('');
  const [raidDuration, setRaidDuration] = useState<number>(25);
  const [showMorningBoot, setShowMorningBoot] = useState(false);
  const [sleepHoursInput, setSleepHoursInput] = useState(String(profile.sleepHours));
  const [pcCountdown, setPcCountdown] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const sunTargetMinutes = getSunlightTargetMinutes(record.c1SkyCondition);
  const sunRemainingSec = sunlightTimer
    ? getRemainingSecondsFromTimer(
        sunlightTimer.startedAt,
        sunlightTimer.durationSeconds,
        now.getTime(),
      )
    : sunTargetMinutes * 60;

  useEffect(() => {
    if (sunlightTimer && sunRemainingSec === 0 && !sunAutoCompleted && !record.c1Completed) {
      setSunAutoCompleted(true);
      onCompleteSunlight();
    }
    if (!sunlightTimer && sunAutoCompleted) {
      setSunAutoCompleted(false);
    }
  }, [sunlightTimer, sunRemainingSec, sunAutoCompleted, record.c1Completed, onCompleteSunlight]);

  useEffect(() => {
    if (pcCountdown === null || pcCountdown <= 0) return;
    const id = window.setInterval(() => {
      setPcCountdown((prev) => (prev === null || prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [pcCountdown]);

  const hydration = useMemo(
    () => computeAdjustedHydrationPlan(profile.weightKg, profile.activityLevel, profile.climate),
    [profile.weightKg, profile.activityLevel, profile.climate],
  );
  const schedule = useMemo(
    () => computeBiologicalSchedule(profile.bedtime, profile.sleepHours, isPenaltyExtendedLockout),
    [profile.bedtime, profile.sleepHours, isPenaltyExtendedLockout],
  );
  const caffeineStatus = useMemo(
    () => getCaffeineBufferStatus(profile.bedtime, profile.sleepHours, now),
    [profile.bedtime, profile.sleepHours, now],
  );
  const exercises = useMemo(
    () => getCalisthenicsRoutine(record.p1Day, strStat),
    [record.p1Day, strStat],
  );
  const sedentaryStatus = useMemo(
    () => isSedentaryAlertActive(record.p2LastMovementAt, now.getTime()),
    [record.p2LastMovementAt, now],
  );

  const mandatoryProgress = useMemo(
    () => countMandatoryCoreProgress(record, profile, mandatoryCoreIds),
    [record, profile, mandatoryCoreIds],
  );

  const isMandatory = (id: CorePillarId) => mandatoryCoreIds.includes(id);

  const pillarCounts: Record<DailyPillar, { done: number; total: number }> = {
    CIRCADIAN: {
      done: [record.c1Completed, record.c2Completed, record.c3Completed].filter(Boolean).length,
      total: 3,
    },
    PHYSICAL: {
      done: [record.p1Completed, record.p2Completed].filter(Boolean).length,
      total: 2,
    },
    COGNITIVE: {
      done: [record.f1Completed, record.f2Completed].filter(Boolean).length,
      total: 2,
    },
    RECOVERY: {
      done: [record.r1Completed, record.r2Completed, record.r3Completed].filter(Boolean).length,
      total: 3,
    },
  };

  const handleLogCaffeineClick = () => {
    if (caffeineStatus.isBufferActive) {
      setShowEarlyCaffeineDialog(true);
    } else {
      onCompleteCaffeineBuffer();
    }
  };

  const handleConfirmEarlyCaffeine = () => {
    const timeLabel = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    onLogEarlyCaffeine(timeLabel);
    setShowEarlyCaffeineDialog(false);
  };

  const handleCustomStepsSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseInt(customStepsInput, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onLogSteps(parsed);
    setCustomStepsInput('');
  };

  const effectiveRaidMult = intFocusMultiplier * (goldRushActive ? 2 : 1);
  const projectedRaidFocusGold = Math.round(calculateDeepRaidGold(raidDuration) * effectiveRaidMult);

  const caffeineStatusText = record.c3Completed
    ? 'Cleared'
    : record.c3CaffeineEarlyLogged
      ? `Early (${record.c3CaffeineLogTime ?? 'Logged'})`
      : caffeineStatus.isBufferActive
        ? `Wait ${formatCountdownMMSS(caffeineStatus.remainingSeconds)}`
        : 'Unlocked';

  // C2 Hydration bar smoothly tracks full daily target after Morning 20% + Salt is cleared
  const hydrationBarTarget = record.c2Completed
    ? hydration.dailyTotalMl
    : hydration.morningTargetMl;
  const hydrationBarPercent =
    hydrationBarTarget > 0
      ? Math.min(100, Math.round((record.c2WaterMl / hydrationBarTarget) * 100))
      : 0;

  return (
    <>
      <SystemCard glowTone={mandatoryProgress.done === mandatoryProgress.total ? 'green' : 'cyan'}>
        <div className="flex flex-col gap-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Layer 1 · Daily Core &amp; Biological Buffs
              </h2>
              <p className="mt-0.5 text-xs text-[#9FB0C2]">
                Mandatory Core ({mandatoryProgress.total} pillars) defends your Streak · Bonus
                protocols grant extra +10 G &amp; buffs
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span
                className={`tabular-num font-display text-xl font-bold ${
                  mandatoryProgress.done === mandatoryProgress.total
                    ? 'text-[#34D399]'
                    : 'text-[#67E8F9]'
                }`}
              >
                {mandatoryProgress.done}
                <span className="text-sm font-normal text-[#677B8E]">
                  /{mandatoryProgress.total}
                </span>
              </span>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#677B8E]">
                Core
              </p>
            </div>
          </div>

          <SystemProgressBar
            progress={
              mandatoryProgress.total > 0 ? mandatoryProgress.done / mandatoryProgress.total : 0
            }
            barTone={mandatoryProgress.done === mandatoryProgress.total ? 'green' : 'cyan'}
            label="Mandatory daily core completion"
          />

          {/* 4-Pillar Segmented Selector */}
          <div
            className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#090F17] p-1 sm:grid-cols-4"
            role="tablist"
            aria-label="Layer 1 pillars"
          >
            {(['PHYSICAL', 'COGNITIVE', 'CIRCADIAN', 'RECOVERY'] as DailyPillar[]).map((pillar) => {
              const isSelected = activePillar === pillar;
              const counts = pillarCounts[pillar];
              const isPillarDone = counts.done === counts.total;
              return (
                <button
                  key={pillar}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActivePillar(pillar)}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-[#172C3F] text-[#67E8F9]'
                      : isPillarDone
                        ? 'text-[#34D399] hover:bg-white/[0.04]'
                        : 'text-[#9FB0C2] hover:text-white'
                  }`}
                >
                  <span>{PILLAR_LABELS[pillar]}</span>
                  <span
                    className={`tabular-num text-[11px] ${
                      isPillarDone
                        ? 'text-[#34D399]'
                        : isSelected
                          ? 'text-[#67E8F9]'
                          : 'text-[#677B8E]'
                    }`}
                  >
                    {counts.done}/{counts.total}
                  </span>
                </button>
              );
            })}
          </div>

          <SystemDivider glowTone="gray" />

          {/* PILLAR 1: CIRCADIAN (C1, C2, C3) */}
          {activePillar === 'CIRCADIAN' && (
            <div className="divide-y divide-white/[0.06]">
              {/* C1: Morning Sunlight */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Sun
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.c1Completed ? 'text-[#10B981]' : 'text-[#EAB308]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">C1</span>
                        Morning Sunlight
                        <span className="ml-2 text-[11px] font-medium text-[#9FB0C2]">
                          · {isMandatory('SUNLIGHT') ? 'Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#9FB0C2]">
                        {sunTargetMinutes} min outdoor morning light · +VIT · Persists across reload
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.c1Completed ? 'text-[#34D399]' : 'text-[#FDE047]'
                    }`}
                  >
                    {record.c1Completed ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Cleared
                      </span>
                    ) : (
                      formatCountdownMMSS(sunRemainingSec)
                    )}
                  </span>
                </div>

                {!record.c1Completed && (
                  <div className="mt-3.5 flex flex-col gap-2.5">
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['CLEAR', 'CLOUDY', 'OVERCAST'] as SkyCondition[]).map((sky) => {
                        const shortLabel =
                          sky === 'CLEAR' ? 'Clear' : sky === 'CLOUDY' ? 'Cloudy' : 'Overcast';
                        return (
                          <button
                            key={sky}
                            type="button"
                            aria-label={SKY_CONDITION_LABELS[sky]}
                            onClick={() => {
                              if (sunlightTimer) onCancelSunlightTimer();
                              onSetSkyCondition(sky);
                            }}
                            className={`cursor-pointer whitespace-nowrap rounded-lg border px-2 py-2 text-[11px] font-semibold transition-colors ${
                              record.c1SkyCondition === sky
                                ? 'border-[#EAB308]/55 bg-[#261E0B] text-[#FDE047]'
                                : 'border-white/[0.08] bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                            }`}
                          >
                            {shortLabel} · {DAILY_CORE_CONSTANTS.SUNLIGHT_MINUTES[sky]}m
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {!sunlightTimer ? (
                        <SystemButton
                          glowTone="cyan"
                          onClick={() => onStartSunlightTimer(sunTargetMinutes * 60)}
                          className="flex-1"
                        >
                          Start {sunTargetMinutes}m Timer
                        </SystemButton>
                      ) : (
                        <SystemButton
                          glowTone="gold"
                          onClick={onCancelSunlightTimer}
                          className="flex-1"
                        >
                          Cancel Timer ({formatCountdownMMSS(sunRemainingSec)})
                        </SystemButton>
                      )}
                      <SystemButton
                        glowTone="green"
                        variant="solid"
                        onClick={() => {
                          if (sunlightTimer) onCancelSunlightTimer();
                          onCompleteSunlight();
                        }}
                        className="flex-1"
                      >
                        Log Offline Sunlight
                      </SystemButton>
                    </div>
                  </div>
                )}
              </div>

              {/* C2: Adjusted Hydration Protocol */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Droplets
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.c2Completed ? 'text-[#10B981]' : 'text-[#22D3EE]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">C2</span>
                        Hydration Protocol
                        <span className="ml-2 text-[11px] font-medium text-[#67E8F9]">
                          · {isMandatory('HYDRATION') ? 'Mandatory Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        {record.c2Completed
                          ? `Full Day: ${record.c2WaterMl} / ${hydration.dailyTotalMl} ml (Morning 20% + Salt Cleared)`
                          : `Morning 20%: ${record.c2WaterMl} / ${hydration.morningTargetMl} ml · Daily Goal: ${hydration.dailyTotalMl} ml`}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.c2WaterMl >= hydration.dailyTotalMl
                        ? 'text-[#34D399]'
                        : record.c2Completed
                          ? 'text-[#67E8F9]'
                          : 'text-white'
                    }`}
                  >
                    {hydrationBarPercent}%
                  </span>
                </div>

                <div className="mt-3">
                  <SystemProgressBar
                    progress={
                      hydrationBarTarget > 0 ? record.c2WaterMl / hydrationBarTarget : 0
                    }
                    barTone={record.c2Completed ? 'cyan' : 'green'}
                    label="Hydration progress"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <SystemButton glowTone="cyan" onClick={() => onLogHydration(250)}>
                    +250 ml
                  </SystemButton>
                  <SystemButton glowTone="cyan" onClick={() => onLogHydration(500)}>
                    +500 ml
                  </SystemButton>
                  <SystemButton
                    glowTone={record.c2MineralSaltAdded ? 'green' : 'gold'}
                    onClick={() => onLogHydration(0, !record.c2MineralSaltAdded)}
                  >
                    {record.c2MineralSaltAdded ? 'Mineral Salt Added' : '+ Mineral Salt'}
                  </SystemButton>
                  {!record.c2Completed && (
                    <SystemButton
                      glowTone="green"
                      variant="solid"
                      onClick={() =>
                        onLogHydration(
                          Math.max(0, hydration.morningTargetMl - record.c2WaterMl),
                          true,
                        )
                      }
                      className="flex-1"
                    >
                      Complete Morning 20%
                    </SystemButton>
                  )}
                </div>
              </div>

              {/* C3: Caffeine Buffer (Zero Dev Test Buttons) */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Coffee
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.c3Completed
                          ? 'text-[#10B981]'
                          : record.c3CaffeineEarlyLogged
                            ? 'text-[#EF4444]'
                            : 'text-[#EAB308]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">C3</span>
                        Caffeine Delay (+90 min)
                        <span className="ml-2 text-[11px] font-medium text-[#9FB0C2]">
                          · {isMandatory('CAFFEINE') ? 'Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        Wake {caffeineStatus.wakeUpLabel} → Safe Unlock {caffeineStatus.unlockLabel} · +SEN
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.c3Completed
                        ? 'text-[#34D399]'
                        : record.c3CaffeineEarlyLogged
                          ? 'text-[#FCA5A5]'
                          : caffeineStatus.isBufferActive
                            ? 'text-[#FDE047]'
                            : 'text-[#67E8F9]'
                    }`}
                  >
                    {caffeineStatusText}
                  </span>
                </div>

                {record.c3CaffeineEarlyLogged ? (
                  <p className="mt-2.5 text-xs text-[#FCA5A5]">
                    Early caffeine logged at {record.c3CaffeineLogTime}. Adenosine clearance
                    interrupted — expect an afternoon energy dip.
                  </p>
                ) : !record.c3Completed ? (
                  <div className="mt-3">
                    <SystemButton
                      glowTone={caffeineStatus.isBufferActive ? 'gold' : 'green'}
                      variant={caffeineStatus.isBufferActive ? 'subtle' : 'solid'}
                      onClick={handleLogCaffeineClick}
                      className="w-full"
                    >
                      {caffeineStatus.isBufferActive
                        ? 'Log Caffeine (Early — Still in 90m Buffer)'
                        : 'Log Caffeine & Clear C3'}
                    </SystemButton>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* PILLAR 2: PHYSICAL (P1, P2) */}
          {activePillar === 'PHYSICAL' && (
            <div className="divide-y divide-white/[0.06]">
              {/* P1: Automated Calisthenics */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Dumbbell
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.p1Completed ? 'text-[#10B981]' : 'text-[#22D3EE]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">P1</span>
                        Calisthenics · Day {record.p1Day}
                        <span className="ml-2 text-[11px] font-medium text-[#67E8F9]">
                          · {isMandatory('PHYSICAL') ? 'Mandatory Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#9FB0C2]">
                        {record.p1Day === 'A'
                          ? 'Strength & Posture (Anti-Desk Sitting)'
                          : 'Core Stability & Spine Decompression'}{' '}
                        · Rest {calisthenicsRestSeconds}s (AGI) · +STR
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.p1Completed ? 'text-[#34D399]' : 'text-[#FDE047]'
                    }`}
                  >
                    {record.p1Completed ? 'Cleared' : `STR ${strStat} Scaled`}
                  </span>
                </div>

                <ul className="mt-3 divide-y divide-white/[0.06] rounded-lg border border-white/[0.07] bg-[#0B121B] px-3.5 py-1 text-xs">
                  {exercises.map((ex) => (
                    <li key={ex.id} className="flex items-center justify-between py-2">
                      <span className="text-[#E6EEF5]">{ex.name}</span>
                      <span className="tabular-num font-semibold text-[#67E8F9]">
                        {ex.sets} × {ex.targetAmount} {ex.unit}
                      </span>
                    </li>
                  ))}
                </ul>

                {!record.p1Completed && (
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <SystemButton
                      glowTone="cyan"
                      variant="solid"
                      onClick={() => setShowCalisthenicsModal(true)}
                      className="flex-1"
                    >
                      Start Guided Routine
                    </SystemButton>
                    <SystemButton glowTone="green" onClick={onCompleteCalisthenics}>
                      Log Offline Workout
                    </SystemButton>
                  </div>
                )}
              </div>

              {/* P2: Dynamic Step System (Zero Dev Test Buttons) */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Footprints
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.p2Completed ? 'text-[#10B981]' : 'text-[#22D3EE]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">P2</span>
                        Dynamic Step System
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        Streak {stepProgression.consecutiveCompletions}/
                        {DAILY_CORE_CONSTANTS.STEP_STREAK_REQUIRED} days to +
                        {DAILY_CORE_CONSTANTS.STEP_INCREMENT} (ceiling{' '}
                        {DAILY_CORE_CONSTANTS.STEP_CEILING.toLocaleString()}) · +AGI
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.p2Completed ? 'text-[#34D399]' : 'text-white'
                    }`}
                  >
                    {record.p2Steps.toLocaleString()} / {record.p2TargetSteps.toLocaleString()}
                  </span>
                </div>

                <div className="mt-3">
                  <SystemProgressBar
                    progress={record.p2TargetSteps > 0 ? record.p2Steps / record.p2TargetSteps : 0}
                    barTone={record.p2Completed ? 'green' : 'cyan'}
                    label="Daily step baseline progress"
                  />
                </div>

                {sedentaryStatus.isStagnant ? (
                  <div
                    role="alert"
                    className="mt-3 flex flex-col gap-2.5 rounded-lg border border-[#EF4444]/40 bg-[#210D12] p-3.5"
                  >
                    <div className="flex items-start gap-2 text-xs text-[#FCA5A5]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
                      <span>
                        120m stationary warning — take a 3-minute walking break (300 steps).
                      </span>
                    </div>
                    <SystemButton
                      glowTone="gold"
                      variant="solid"
                      onClick={() => onLogSteps(DAILY_CORE_CONSTANTS.STEP_CHUNKS.FOCUS_RESET)}
                      className="w-full"
                    >
                      Log 3-Min Walking Break (+300 Steps)
                    </SystemButton>
                  </div>
                ) : (
                  <p className="tabular-num mt-2 text-xs text-[#677B8E]">
                    Stationary timer: {sedentaryStatus.minutesStationary}m /{' '}
                    {DAILY_CORE_CONSTANTS.SEDENTARY_NUDGE_MINUTES}m
                  </p>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <SystemButton
                    glowTone="cyan"
                    onClick={() => onLogSteps(DAILY_CORE_CONSTANTS.STEP_CHUNKS.MORNING_WALK)}
                  >
                    Morning Walk (+700)
                  </SystemButton>
                  <SystemButton
                    glowTone="cyan"
                    onClick={() => onLogSteps(DAILY_CORE_CONSTANTS.STEP_CHUNKS.FOCUS_RESET)}
                  >
                    Focus Reset (+300)
                  </SystemButton>
                  <SystemButton
                    glowTone="cyan"
                    onClick={() => onLogSteps(DAILY_CORE_CONSTANTS.STEP_CHUNKS.FAMILY_WALK)}
                  >
                    Family Walk (+2,000)
                  </SystemButton>
                  <SystemButton
                    glowTone="cyan"
                    onClick={() => onLogSteps(DAILY_CORE_CONSTANTS.STEP_CHUNKS.HOUSEHOLD)}
                  >
                    Household (+500)
                  </SystemButton>
                </div>

                <form onSubmit={handleCustomStepsSubmit} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Custom steps to add"
                    placeholder="Custom steps..."
                    value={customStepsInput}
                    onChange={(e) => setCustomStepsInput(e.target.value.replace(/\D/g, ''))}
                    className="tabular-num flex-1 rounded-lg border border-white/10 bg-[#070C13] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
                  />
                  <SystemButton type="submit" glowTone="gold">
                    Add Steps
                  </SystemButton>
                </form>
              </div>
            </div>
          )}

          {/* PILLAR 3: COGNITIVE (F1, F2) */}
          {activePillar === 'COGNITIVE' && (
            <div className="divide-y divide-white/[0.06]">
              {/* F1: Flexible 25m / 50m / 90m Deep Raid */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Brain
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.f1Completed ? 'text-[#10B981]' : 'text-[#22D3EE]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">F1</span>
                        Deep Focus Raid
                        <span className="ml-2 text-[11px] font-medium text-[#67E8F9]">
                          · {isMandatory('FOCUS') ? 'Mandatory Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        {raidDuration}m block yields +{projectedRaidFocusGold} G Focus Gold (
                        {effectiveRaidMult}x{goldRushActive ? ' w/ Gold Rush' : ''}) · +INT
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.f1Completed ? 'text-[#34D399]' : 'text-[#FDE047]'
                    }`}
                  >
                    {record.f1Completed ? `${record.f1FocusedMinutes}m Logged` : 'Ready'}
                  </span>
                </div>

                {record.f1GoldMinted > 0 && (
                  <p className="tabular-num mt-2 text-xs font-medium text-[#FDE047]">
                    Focus Gold Minted Today: +{record.f1GoldMinted} G
                  </p>
                )}

                <div className="mt-3 grid grid-cols-3 gap-1.5">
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

                <div className="mt-3">
                  <SystemButton
                    glowTone={record.f1Completed ? 'green' : 'cyan'}
                    variant={record.f1Completed ? 'subtle' : 'solid'}
                    onClick={() => onStartDeepRaid(raidDuration)}
                    className="w-full"
                  >
                    <Swords className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {record.f1Completed
                        ? `Enter Bonus ${raidDuration}m Deep Raid (+${projectedRaidFocusGold} G)`
                        : `Enter ${raidDuration}m Deep Raid (+${projectedRaidFocusGold + DAILY_CORE_CONSTANTS.DAILY_QUEST_GOLD} G)`}
                    </span>
                  </SystemButton>
                </div>

                {raidBailouts.length > 0 && (
                  <p className="mt-2.5 text-xs text-[#FCA5A5]">
                    Bailout Log ({raidBailouts.length}): Latest &ldquo;{raidBailouts[0].reason}&rdquo; (
                    {raidBailouts[0].date}, {raidBailouts[0].elapsedMinutes}m)
                  </p>
                )}
              </div>

              {/* F2: System OS Morning Boot Mode */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Shield
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.f2Completed
                          ? 'text-[#10B981]'
                          : isPenaltyExtendedLockout
                            ? 'text-[#EF4444]'
                            : 'text-[#22D3EE]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">F2</span>
                        Morning Boot Shield
                        <span className="ml-2 text-[11px] font-medium text-[#9FB0C2]">
                          · {isMandatory('MORNING_BOOT') ? 'Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        {schedule.morningBootHours}h screen-free sanctuary ({schedule.wakeUp} –{' '}
                        {schedule.morningBootEnd}) · +SEN
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.f2Completed
                        ? 'text-[#34D399]'
                        : isPenaltyExtendedLockout
                          ? 'text-[#FCA5A5]'
                          : 'text-[#FDE047]'
                    }`}
                  >
                    {record.f2Completed
                      ? 'Synchronized'
                      : isPenaltyExtendedLockout
                        ? '3h Penalty Lock'
                        : '2h Lock'}
                  </span>
                </div>

                <div className="mt-3.5">
                  <SystemButton
                    glowTone={record.f2Completed ? 'green' : 'cyan'}
                    onClick={() => setShowMorningBoot(true)}
                    className="w-full"
                  >
                    {record.f2Completed ? 'Open Morning Boot HUD' : 'Launch Morning Boot HUD'}
                  </SystemButton>
                </div>
              </div>
            </div>
          )}

          {/* PILLAR 4: RECOVERY (R1, R2, R3) */}
          {activePillar === 'RECOVERY' && (
            <div className="divide-y divide-white/[0.06]">
              {/* R1: Warm Light Transition */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Sunset
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.r1Completed ? 'text-[#10B981]' : 'text-[#EAB308]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#FDE047]">R1</span>
                        Warm Light Transition (-90m)
                        <span className="ml-2 text-[11px] font-medium text-[#9FB0C2]">
                          · {isMandatory('WARM_LIGHT') ? 'Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        Scheduled {schedule.warmLightStart} · Shift to warm ambient lighting · +VIT
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.r1Completed ? 'text-[#34D399]' : 'text-[#FDE047]'
                    }`}
                  >
                    {record.r1Completed ? 'Cleared' : schedule.warmLightStart}
                  </span>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  <SystemButton
                    glowTone={record.r1AmberModeActive ? 'gold' : 'gray'}
                    onClick={() => onToggleAmberMode(!record.r1AmberModeActive)}
                    className="flex-1"
                  >
                    {record.r1AmberModeActive ? 'Amber Filter: On' : 'Amber Filter: Off'}
                  </SystemButton>
                  {!record.r1Completed && (
                    <SystemButton
                      glowTone="green"
                      variant="solid"
                      onClick={onCompleteWarmLight}
                      className="flex-1"
                    >
                      Confirm Warm Light
                    </SystemButton>
                  )}
                </div>
              </div>

              {/* R2: Smart Sleep Wake-Up */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Moon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.r2Completed ? 'text-[#10B981]' : 'text-[#22D3EE]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#67E8F9]">R2</span>
                        Smart Sleep Wake-Up ({profile.sleepHours}h Target)
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        Window {schedule.bedtime} → {schedule.wakeUp} · +VIT
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.r2Completed ? 'text-[#34D399]' : 'text-white'
                    }`}
                  >
                    {record.r2Completed
                      ? `${record.r2LoggedSleepHours ?? profile.sleepHours}h Logged`
                      : `${profile.sleepHours}h Goal`}
                  </span>
                </div>

                {!record.r2Completed && (
                  <div className="mt-3 flex items-center gap-2">
                    <label htmlFor="sleep-hours-log" className="text-xs font-medium text-[#9FB0C2]">
                      Hours
                    </label>
                    <input
                      id="sleep-hours-log"
                      type="text"
                      inputMode="decimal"
                      value={sleepHoursInput}
                      onChange={(e) => setSleepHoursInput(e.target.value)}
                      className="tabular-num w-20 rounded-lg border border-white/10 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                    />
                    <SystemButton
                      glowTone="green"
                      variant="solid"
                      onClick={() =>
                        onCompleteSleepWindow(Number(sleepHoursInput) || profile.sleepHours)
                      }
                      className="flex-1"
                    >
                      Log Sleep Window
                    </SystemButton>
                  </div>
                )}
              </div>

              {/* R3: PC & Phone Shutdown Curfew */}
              <div className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Power
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        record.r3Completed ? 'text-[#10B981]' : 'text-[#EF4444]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        <span className="tabular-num mr-1.5 text-xs text-[#FCA5A5]">R3</span>
                        PC &amp; Phone Shutdown Curfew (-45m)
                        <span className="ml-2 text-[11px] font-medium text-[#67E8F9]">
                          · {isMandatory('CURFEW') ? 'Mandatory Core' : 'Bonus Buff'}
                        </span>
                      </p>
                      <p className="tabular-num mt-0.5 text-xs text-[#9FB0C2]">
                        Curfew {schedule.shutdownCurfew} · PC Lockout {schedule.pcLockout} · +SEN
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-num shrink-0 text-xs font-semibold ${
                      record.r3Completed ? 'text-[#34D399]' : 'text-[#FCA5A5]'
                    }`}
                  >
                    {record.r3Completed ? 'Verified' : schedule.shutdownCurfew}
                  </span>
                </div>

                {pcCountdown !== null && (
                  <div
                    role="alert"
                    className="mt-3 rounded-lg border border-[#EF4444]/40 bg-[#210D12] p-3 text-center text-xs font-semibold text-[#FCA5A5]"
                  >
                    {pcCountdown > 0
                      ? `Station Closing — Lockout in ${pcCountdown}s. Power down your station.`
                      : 'PC Lockout Engaged — Power down station and verify below.'}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  <SystemButton
                    glowTone={record.r3GrayscaleActive ? 'cyan' : 'gray'}
                    onClick={() => onToggleGrayscaleMode(!record.r3GrayscaleActive)}
                    className="flex-1"
                  >
                    {record.r3GrayscaleActive ? 'Grayscale: On' : 'Night Detox Grayscale'}
                  </SystemButton>

                  {!record.r3Completed && (
                    <SystemButton
                      glowTone="red"
                      onClick={() =>
                        setPcCountdown(DAILY_CORE_CONSTANTS.PC_LOCKOUT_COUNTDOWN_SECONDS)
                      }
                      className="flex-1"
                    >
                      Start 60s Lockout
                    </SystemButton>
                  )}
                </div>

                {!record.r3Completed && (
                  <SystemButton
                    glowTone="green"
                    variant="solid"
                    onClick={() => {
                      setPcCountdown(null);
                      onCompleteShutdownCurfew();
                    }}
                    className="mt-2.5 w-full"
                  >
                    Verify PC Shutdown &amp; Phone on Nightstand
                  </SystemButton>
                )}
              </div>
            </div>
          )}

          {/* Layer 1 End-of-Day Mandatory Core Evaluation */}
          <div className="border-t border-white/[0.08] pt-3.5">
            {record.evaluated ? (
              <p
                className={`text-center text-xs font-semibold ${
                  mandatoryProgress.missingIds.length === 0 ? 'text-[#34D399]' : 'text-[#FCA5A5]'
                }`}
              >
                {mandatoryProgress.missingIds.length === 0
                  ? `Day Finalized · All ${mandatoryProgress.total}/${mandatoryProgress.total} Mandatory Core Pillars Secured`
                  : `Day Finalized · ${mandatoryProgress.missingIds.length} Mandatory Pillar(s) missed → Penalty Zone evaluated`}
              </p>
            ) : (
              <SystemButton
                glowTone={mandatoryProgress.missingIds.length === 0 ? 'green' : 'gold'}
                variant={mandatoryProgress.missingIds.length === 0 ? 'solid' : 'subtle'}
                onClick={onFinalizeDailyCoreDay}
                className="w-full"
              >
                {mandatoryProgress.missingIds.length === 0
                  ? `Finalize Day & Claim Streak (${mandatoryProgress.done}/${mandatoryProgress.total} Core)`
                  : `End Day & Evaluate (${mandatoryProgress.missingIds.length} Core Left)`}
              </SystemButton>
            )}
          </div>
        </div>
      </SystemCard>

      {/* C3 Early Caffeine Coaching Modal */}
      {showEarlyCaffeineDialog && (
        <SystemDialog
          title="Early Caffeine Notice"
          subtitle="Adenosine clearance window is still active"
          onDismiss={() => setShowEarlyCaffeineDialog(false)}
        >
          <div className="flex flex-col gap-4 text-xs leading-relaxed text-[#9FB0C2]">
            <p>
              Logging caffeine before{' '}
              <strong className="tabular-num text-white">{caffeineStatus.unlockLabel}</strong>{' '}
              blocks morning adenosine clearance and often triggers an afternoon energy crash.
            </p>
            <div className="flex justify-end gap-2">
              <SystemButton glowTone="cyan" variant="solid" onClick={() => setShowEarlyCaffeineDialog(false)}>
                Wait Until {caffeineStatus.unlockLabel}
              </SystemButton>
              <SystemButton glowTone="gold" onClick={handleConfirmEarlyCaffeine}>
                Log Anyway
              </SystemButton>
            </div>
          </div>
        </SystemDialog>
      )}

      {/* P1 Guided Calisthenics Modal (with AGI-Shortened Rest Timer) */}
      {showCalisthenicsModal && (
        <CalisthenicsGuideModal
          day={record.p1Day}
          exercises={exercises}
          strStat={strStat}
          restDurationSeconds={calisthenicsRestSeconds}
          onDismiss={() => setShowCalisthenicsModal(false)}
          onCompleteRoutine={() => {
            setShowCalisthenicsModal(false);
            onCompleteCalisthenics();
          }}
        />
      )}

      {/* F2 Morning Boot Full-Screen Overlay */}
      {showMorningBoot && (
        <MorningBootOverlay
          profile={profile}
          record={record}
          hydration={hydration}
          schedule={schedule}
          caffeineCountdownLabel={caffeineStatusText}
          onCompleteSunlight={() => {
            if (sunlightTimer) onCancelSunlightTimer();
            onCompleteSunlight();
          }}
          onLogMorningHydration={() =>
            onLogHydration(Math.max(0, hydration.morningTargetMl - record.c2WaterMl), true)
          }
          onOpenCalisthenics={() => {
            setShowMorningBoot(false);
            setShowCalisthenicsModal(true);
          }}
          onCompleteMorningBoot={() => {
            onCompleteMorningBoot();
            setShowMorningBoot(false);
          }}
          onExitPreview={() => setShowMorningBoot(false)}
        />
      )}
    </>
  );
}
