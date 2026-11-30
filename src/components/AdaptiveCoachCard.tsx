import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Edit3,
  HeartHandshake,
  Minus,
  Moon,
  PauseCircle,
  Plus,
  Send,
  Sparkles,
  Sunrise,
  Swords,
  Zap,
} from 'lucide-react';
import {
  AdaptiveCoachState,
  DailyCoachPlan,
  DailyCoreRecord,
  EnergyMode,
  SpiralTrigger,
} from '../types/system';
import {
  MORNING_STEP_SUGGESTIONS,
  SPIRAL_TRIGGER_LABELS,
  computeSleepWindowHours,
  computeWeeklyCoachAudit,
  evaluateCoachPillars,
  formatTime24To12,
  getMissionMetricActionLabel,
  getMissionMetricLabel,
} from '../logic/adaptiveCoachEngine';
import { SystemButton, SystemCard, SystemDivider, SystemProgressBar } from './SystemComponents';

interface AdaptiveCoachCardProps {
  coach: AdaptiveCoachState;
  planToday: DailyCoachPlan;
  dailyCoreToday: DailyCoreRecord;
  dailyCoreByDate: Record<string, DailyCoreRecord>;
  todayStr: string;
  nextProjectFloorTitle?: string | null;
  onSetEnergyMode: (mode: EnergyMode) => void;
  onIncrementOutreach: (delta: number) => void;
  onUpdateMorningStep: (step: string) => void;
  onLockNightMission: (tomorrowStep: string) => void;
  onHonorSleepCutoff: () => void;
  onStartPlannedLeisure: (minutes: number) => void;
  onStartQuickStrike: (minutes: number) => void;
  onOpenPauseSpiral: () => void;
  onEditMission: () => void;
  onDismissWelcomeBack: (reason: SpiralTrigger | null, startTenMinRestart?: boolean) => void;
}

const ENERGY_OPTIONS: { id: EnergyMode; label: string; hint: string }[] = [
  { id: 'HIGH', label: 'High', hint: 'Push Day' },
  { id: 'NORMAL', label: 'Normal', hint: 'Steady' },
  { id: 'LOW', label: 'Low · Min Day', hint: 'Keep Streak' },
];

const LEISURE_PRESETS = [20, 30, 45] as const;

const WELCOME_BACK_REASONS: readonly SpiralTrigger[] = [
  'EXHAUSTED',
  'OVERWHELMED',
  'BORED_SCROLL',
  'NO_PLAN',
  'ARGUMENT_STRESS',
] as const;

export function AdaptiveCoachCard({
  coach,
  planToday,
  dailyCoreToday,
  dailyCoreByDate,
  todayStr,
  nextProjectFloorTitle,
  onSetEnergyMode,
  onIncrementOutreach,
  onUpdateMorningStep,
  onLockNightMission,
  onHonorSleepCutoff,
  onStartPlannedLeisure,
  onStartQuickStrike,
  onOpenPauseSpiral,
  onEditMission,
  onDismissWelcomeBack,
}: AdaptiveCoachCardProps) {
  const [editingMorningStep, setEditingMorningStep] = useState(false);
  const [morningDraft, setMorningDraft] = useState(planToday.morningStep);
  const [tomorrowDraft, setTomorrowDraft] = useState(planToday.tomorrowStep);
  const [leisureMinutes, setLeisureMinutes] = useState<number>(planToday.plannedLeisureMinutes || 30);
  const [showWeeklyAudit, setShowWeeklyAudit] = useState(false);
  const [selectedReturnReason, setSelectedReturnReason] = useState<SpiralTrigger | null>(null);

  const progress = useMemo(
    () => evaluateCoachPillars(planToday, coach.mission, dailyCoreToday),
    [planToday, coach.mission, dailyCoreToday],
  );

  const weeklyAudit = useMemo(
    () => computeWeeklyCoachAudit(coach, dailyCoreByDate, todayStr),
    [coach, dailyCoreByDate, todayStr],
  );

  const sleepHoursTarget = computeSleepWindowHours(
    coach.mission.bedCutoff24,
    coach.mission.wakeTarget24,
  );
  const wakeLabel = formatTime24To12(coach.mission.wakeTarget24);
  const metricLabel = getMissionMetricLabel(coach.mission);
  const metricActionLabel = getMissionMetricActionLabel(coach.mission);

  const handleSaveMorningStep = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = morningDraft.trim();
    if (!cleaned) return;
    onUpdateMorningStep(cleaned);
    setEditingMorningStep(false);
  };

  const handleSaveNightLock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tomorrowDraft.trim();
    if (!cleaned) return;
    onLockNightMission(cleaned);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Zero-Shame Welcome Back Card (replaces red Penalty Zone in Adaptive Coach mode) */}
      {coach.welcomeBack && !coach.welcomeBack.dismissed && (
        <SystemCard glowTone="cyan">
          <div className="flex flex-col gap-3.5">
            <div className="flex items-start gap-3">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                  Welcome Back · Fresh Slate
                </p>
                <h2 className="font-display mt-0.5 text-lg font-bold text-white">
                  Zero debt. Zero guilt. Pick up right here.
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                  You stepped away for {coach.welcomeBack.missedDaysCount} day
                  {coach.welcomeBack.missedDaysCount === 1 ? '' : 's'}. In Adaptive Coach mode,
                  missed days never stack penalties. Tap what pulled you off track so I can adapt,
                  then win 10 minutes today.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {WELCOME_BACK_REASONS.map((reason) => {
                const active = selectedReturnReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setSelectedReturnReason(active ? null : reason)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[#22D3EE]/70 bg-[#153142] text-[#67E8F9]'
                        : 'border-white/10 bg-[#0A111A] text-[#9FB0C2] hover:text-white'
                    }`}
                  >
                    {SPIRAL_TRIGGER_LABELS[reason]}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              <SystemButton
                glowTone="cyan"
                variant="solid"
                onClick={() => onDismissWelcomeBack(selectedReturnReason, true)}
                className="flex-1"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start 10m Quick Restart</span>
              </SystemButton>
              <SystemButton
                glowTone="gray"
                onClick={() => onDismissWelcomeBack(selectedReturnReason, false)}
              >
                Just Start Fresh
              </SystemButton>
            </div>
          </div>
        </SystemCard>
      )}

      {/* Main Adaptive Coach Command Hub */}
      <SystemCard glowTone={progress.isDayWin ? 'green' : 'cyan'}>
        {/* Header + 1-Tap Pause Spiral Circuit Breaker */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                Adaptive Coach · 1 Focused Mission
              </p>
              <button
                type="button"
                onClick={onEditMission}
                aria-label="Edit primary mission"
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-[#0D1824] px-2 py-0.5 text-[10px] font-semibold text-[#9FB0C2] transition-colors hover:border-[#22D3EE]/50 hover:text-white"
              >
                <Edit3 className="h-3 w-3" aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>
            <h2 className="font-display mt-0.5 text-lg font-bold text-white sm:text-xl">
              {coach.mission.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#9FB0C2]">
              <span className="inline-flex items-center gap-1">
                <Sunrise className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                <span>Wake {wakeLabel}</span>
              </span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Moon className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
                <span>
                  Cutoff {formatTime24To12(coach.mission.bedCutoff24)} ({sleepHoursTarget}h)
                </span>
              </span>
              <span className="text-white/20" aria-hidden="true">·</span>
              <span>{coach.mission.officeWindowLabel}</span>
            </p>
          </div>

          <SystemButton
            glowTone="gold"
            onClick={onOpenPauseSpiral}
            aria-label="Open Pause Spiral reset"
            className="min-h-[38px] w-full shrink-0 px-3 py-1.5 sm:w-auto"
          >
            <PauseCircle className="h-4 w-4 text-[#FDE047]" aria-hidden="true" />
            <span>Pause Spiral</span>
          </SystemButton>
        </div>

        {/* Daily Energy Check-In (Scales today's bar automatically) */}
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#0A121C] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white">Today&apos;s Energy Level</span>
            <span className="tabular-num text-[11px] font-semibold text-[#67E8F9]">
              {progress.doneCount}/{progress.total} Pillars{' '}
              {progress.isDayWin
                ? '· Day Secured'
                : `(Need ${progress.requiredForWin} to keep momentum)`}
            </span>
          </div>

          <div
            className="mt-2.5 grid grid-cols-3 gap-1.5"
            role="group"
            aria-label="Daily energy level"
          >
            {ENERGY_OPTIONS.map((opt) => {
              const active = planToday.energyMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetEnergyMode(opt.id)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-lg border px-2 py-2 text-center transition-colors ${
                    active
                      ? opt.id === 'LOW'
                        ? 'border-[#10B981]/65 bg-[#0F261F] text-[#6EE7B7]'
                        : 'border-[#22D3EE]/70 bg-[#143041] text-[#67E8F9]'
                      : 'border-white/[0.08] bg-[#070C13] text-[#9FB0C2] hover:text-white'
                  }`}
                >
                  <p className="text-xs font-semibold">{opt.label}</p>
                  <p className="text-[10px] opacity-80">{opt.hint}</p>
                </button>
              );
            })}
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-[#9FB0C2]">
            {progress.targets.guidance}
          </p>

          <div className="mt-2.5">
            <SystemProgressBar
              progress={progress.doneCount / progress.total}
              barTone={progress.isDayWin ? 'green' : 'cyan'}
              label="Adaptive Coach 3-pillar progress"
            />
          </div>
        </div>

        {/* The 3 Simple Daily Pillars (Zero 10-Quest Overwhelm) */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          {/* Pillar 1: Morning Outreach & Quick-Strike */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
              progress.morningDone
                ? 'border-[#10B981]/45 bg-[#0B1E18]'
                : 'border-white/[0.08] bg-[#0A111A]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                  1 · Morning Strike ({wakeLabel})
                </span>
                {progress.morningDone && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Done
                  </span>
                )}
              </div>

              {!editingMorningStep ? (
                <div className="mt-2 flex items-start justify-between gap-2">
                  <p className="text-xs font-medium leading-relaxed text-white">
                    {planToday.morningStep}
                  </p>
                  <button
                    type="button"
                    aria-label="Edit today's morning step"
                    onClick={() => {
                      setMorningDraft(planToday.morningStep);
                      setEditingMorningStep(true);
                    }}
                    className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#677B8E] hover:bg-white/[0.06] hover:text-white"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveMorningStep} className="mt-2 flex flex-col gap-2">
                  <input
                    type="text"
                    aria-label="Today's morning step"
                    value={morningDraft}
                    onChange={(e) => setMorningDraft(e.target.value)}
                    autoFocus
                    className="w-full rounded-lg border border-white/15 bg-[#060B11] px-2.5 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  />
                  {nextProjectFloorTitle && (
                    <button
                      type="button"
                      onClick={() => setMorningDraft(nextProjectFloorTitle)}
                      className="cursor-pointer self-start rounded border border-[#22D3EE]/30 bg-[#0D1E2B] px-2 py-1 text-left text-[10px] font-medium text-[#67E8F9] hover:border-[#22D3EE]/65"
                    >
                      Use Next Project Floor
                    </button>
                  )}
                  <div className="flex justify-end gap-1.5">
                    <SystemButton
                      glowTone="gray"
                      onClick={() => setEditingMorningStep(false)}
                      className="min-h-[30px] px-2.5 py-1 text-[11px]"
                    >
                      Cancel
                    </SystemButton>
                    <SystemButton
                      type="submit"
                      glowTone="cyan"
                      variant="solid"
                      className="min-h-[30px] px-2.5 py-1 text-[11px]"
                    >
                      Save
                    </SystemButton>
                  </div>
                </form>
              )}

              {/* Daily Mission Counter */}
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#070C13] px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] uppercase tracking-wider text-[#677B8E]">
                    {metricLabel}
                  </p>
                  <p className="tabular-num text-sm font-bold text-white">
                    {planToday.outreachDone}{' '}
                    <span className="text-xs font-normal text-[#9FB0C2]">
                      / {progress.targets.outreachTarget} today
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${metricLabel} count`}
                    disabled={planToday.outreachDone <= 0}
                    onClick={() => onIncrementOutreach(-1)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-[#0D1622] text-[#9FB0C2] hover:text-white disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Log 1 ${metricLabel}`}
                    onClick={() => onIncrementOutreach(1)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-[#22D3EE]/55 bg-[#122D3D] px-2.5 text-xs font-semibold text-[#67E8F9] hover:border-[#22D3EE] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>+1 {metricActionLabel}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Small-Gap Quick-Strike + Recommended Sprint */}
            <div className="flex gap-1.5">
              <SystemButton
                glowTone="cyan"
                variant={planToday.energyMode === 'LOW' ? 'solid' : 'subtle'}
                onClick={() => onStartQuickStrike(10)}
                className="min-h-[36px] flex-1 px-2.5 py-1.5 text-xs"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>10m Quick</span>
              </SystemButton>
              <SystemButton
                glowTone="cyan"
                variant={planToday.energyMode !== 'LOW' ? 'solid' : 'subtle'}
                onClick={() => onStartQuickStrike(progress.targets.recommendedRaidMinutes)}
                className="min-h-[36px] flex-1 px-2.5 py-1.5 text-xs"
              >
                <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{progress.targets.recommendedRaidMinutes}m Sprint</span>
              </SystemButton>
            </div>
          </div>

          {/* Pillar 2: Planned Guilt-Free Leisure & Bedtime Cutoff */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
              progress.sleepDone
                ? 'border-[#10B981]/45 bg-[#0B1E18]'
                : 'border-white/[0.08] bg-[#0A111A]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FDE047]">
                  2 · Planned Rest &amp; Cutoff
                </span>
                {progress.sleepDone && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Protected
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                After office (6 PM+), enjoy planned guilt-free leisure with a timer—no sneaking
                Reels past{' '}
                <strong className="text-white">
                  {formatTime24To12(coach.mission.bedCutoff24)}
                </strong>
                .
              </p>

              {/* Guilt-Free Leisure Timer Picker */}
              <div className="mt-3 rounded-lg border border-white/[0.07] bg-[#070C13] p-2.5">
                <div className="flex items-center justify-between text-[11px] text-[#9FB0C2]">
                  <span className="inline-flex items-center gap-1 font-medium text-white">
                    <Coffee className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
                    <span>Planned Leisure</span>
                  </span>
                  <span>0 Gold · Timed</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {LEISURE_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setLeisureMinutes(mins)}
                      className={`tabular-num cursor-pointer rounded border py-1 text-[11px] font-semibold transition-colors ${
                        leisureMinutes === mins
                          ? 'border-[#EAB308]/65 bg-[#29200C] text-[#FDE047]'
                          : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
                <SystemButton
                  glowTone="gold"
                  onClick={() => onStartPlannedLeisure(leisureMinutes)}
                  className="mt-2 min-h-[34px] w-full px-2.5 py-1 text-xs"
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start {leisureMinutes}m Guilt-Free Break</span>
                </SystemButton>
              </div>
            </div>

            <SystemButton
              glowTone={progress.sleepDone ? 'green' : 'gold'}
              variant={progress.sleepDone ? 'subtle' : 'solid'}
              disabled={progress.sleepDone}
              onClick={onHonorSleepCutoff}
              className="min-h-[36px] w-full text-xs"
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {progress.sleepDone
                  ? 'Phone-Down Cutoff Honored'
                  : `Honor ${formatTime24To12(coach.mission.bedCutoff24)} Cutoff`}
              </span>
            </SystemButton>
          </div>

          {/* Pillar 3: 2-Minute Night Mission Lock */}
          <div
            className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
              progress.nightLockDone
                ? 'border-[#10B981]/45 bg-[#0B1E18]'
                : 'border-white/[0.08] bg-[#0A111A]'
            }`}
          >
            <form onSubmit={handleSaveNightLock} className="flex flex-1 flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
                    3 · 2-Min Night Lock
                  </span>
                  {progress.nightLockDone && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Locked
                    </span>
                  )}
                </div>

                <label
                  htmlFor="tomorrow-step-input"
                  className="mt-2 block text-xs leading-relaxed text-[#CBD5E1]"
                >
                  Pick tomorrow&apos;s <strong className="text-white">ONE {wakeLabel} step</strong>{' '}
                  so you wake up on autopilot:
                </label>

                <input
                  id="tomorrow-step-input"
                  type="text"
                  value={tomorrowDraft}
                  onChange={(e) => setTomorrowDraft(e.target.value)}
                  placeholder="Type your exact first task for tomorrow morning"
                  className="mt-2 w-full rounded-lg border border-white/12 bg-[#060B11] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
                />

                <div className="mt-2 flex flex-wrap gap-1">
                  {nextProjectFloorTitle && (
                    <button
                      type="button"
                      onClick={() => setTomorrowDraft(nextProjectFloorTitle)}
                      className="cursor-pointer rounded border border-[#22D3EE]/35 bg-[#0D1E2B] px-2 py-1 text-left text-[10px] font-medium text-[#67E8F9] hover:border-[#22D3EE]/70"
                    >
                      Use Next Project Step
                    </button>
                  )}
                  {MORNING_STEP_SUGGESTIONS.slice(0, 2).map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setTomorrowDraft(suggestion)}
                      className="cursor-pointer rounded border border-white/10 bg-[#0D1520] px-2 py-1 text-left text-[10px] text-[#9FB0C2] hover:border-[#22D3EE]/50 hover:text-white"
                    >
                      {idx === 0 ? 'Preset: 5 SaaS DMs' : 'Preset: Follow-ups + 3 DMs'}
                    </button>
                  ))}
                </div>
              </div>

              <SystemButton
                type="submit"
                glowTone={progress.nightLockDone ? 'green' : 'cyan'}
                variant={progress.nightLockDone ? 'subtle' : 'solid'}
                disabled={tomorrowDraft.trim().length === 0}
                className="min-h-[36px] w-full text-xs"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {progress.nightLockDone
                    ? `Update ${wakeLabel} Step`
                    : `Lock Tomorrow’s ${wakeLabel} Step`}
                </span>
              </SystemButton>
            </form>
          </div>
        </div>

        <SystemDivider glowTone="gray" className="my-4" />

        {/* Collapsible Weekly Adaptive Coach Audit */}
        <div>
          <button
            type="button"
            onClick={() => setShowWeeklyAudit((prev) => !prev)}
            aria-expanded={showWeeklyAudit}
            className="flex w-full cursor-pointer items-center justify-between text-xs font-semibold text-[#9FB0C2] transition-colors hover:text-white"
          >
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
              <span>7-Day Coach Audit</span>
              <span className="tabular-num font-normal text-[#677B8E]">
                · {weeklyAudit.totalOutreach} {metricActionLabel.toLowerCase()} · {weeklyAudit.totalFocusMinutes}m focused
              </span>
            </span>
            {showWeeklyAudit ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {showWeeklyAudit && (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#091018] p-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-white/[0.06] bg-[#0D1622] px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">Days Won</p>
                  <p className="tabular-num mt-0.5 text-base font-bold text-[#34D399]">
                    {weeklyAudit.daysWon}/7
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#0D1622] px-3 py-2">
                  <p className="truncate text-[10px] uppercase tracking-wider text-[#677B8E]">
                    {metricLabel}
                  </p>
                  <p className="tabular-num mt-0.5 text-base font-bold text-[#67E8F9]">
                    {weeklyAudit.totalOutreach}
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#0D1622] px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">Focus Mins</p>
                  <p className="tabular-num mt-0.5 text-base font-bold text-white">
                    {weeklyAudit.totalFocusMinutes}m
                  </p>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#0D1622] px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">Spiral Saves</p>
                  <p className="tabular-num mt-0.5 text-base font-bold text-[#FDE047]">
                    {weeklyAudit.spiralSaves}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-[#22D3EE]/25 bg-[#0C1D2A] p-3">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#67E8F9]">
                    Coach Adjustment
                    {weeklyAudit.topTriggerLabel ? ` · Top Pattern: ${weeklyAudit.topTriggerLabel}` : ''}
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#CBD5E1]">
                    {weeklyAudit.recommendation}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </SystemCard>
    </div>
  );
}
