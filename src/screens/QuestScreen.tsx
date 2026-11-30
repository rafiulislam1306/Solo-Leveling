import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Edit3,
  FolderKanban,
  MapPin,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActiveBuffsInventory,
  ActiveStatPerks,
  ActiveTimersState,
  CoachingMode,
  CorePillarId,
  DailyCoreRecord,
  DungeonProject,
  HunterProfile,
  IbadahRecord,
  PRAYER_NAMES,
  PenaltyZoneState,
  PrayerLocationSettings,
  PrayerName,
  Quest,
  QuestCadence,
  QuestDifficulty,
  RaidBailoutEntry,
  SkyCondition,
  StatType,
  StepProgressionState,
  SurvivalOption,
} from '../types/system';
import { countCompletedPrayers } from '../logic/systemEngine';
import { computeBiologicalSchedule } from '../logic/profileEngine';
import { isExtendedLockoutActive } from '../logic/penaltyEngine';
import { PRAYER_METHOD_LABELS } from '../logic/prayerTimeCalculator';
import {
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemDivider,
  SystemProgressBar,
} from '../components/SystemComponents';
import { IbadahSettingsDialog } from '../components/IbadahSettingsDialog';
import { Layer1CoreQuestsCard } from '../components/Layer1CoreQuestsCard';
import { PenaltyZoneCard } from '../components/PenaltyZoneCard';

interface QuestScreenProps {
  quests: Quest[];
  dungeons: DungeonProject[];
  ibadahToday: IbadahRecord;
  prayerTimes: Record<PrayerName, string>;
  prayerSettings: PrayerLocationSettings;
  ibadahDebt: number;
  dailyCoreToday: DailyCoreRecord;
  profile: HunterProfile;
  strStat: number;
  userGold: number;
  stepProgression: StepProgressionState;
  raidBailouts: RaidBailoutEntry[];
  penaltyZone: PenaltyZoneState;
  perks: ActiveStatPerks;
  rpgBuffs: ActiveBuffsInventory;
  mandatoryCoreIds: CorePillarId[];
  activeTimers: ActiveTimersState;
  coachingMode: CoachingMode;
  ibadahEnabled: boolean;
  onOpenSettings: () => void;
  onTogglePrayer: (prayer: PrayerName) => void;
  onFinalizeIbadahDay: () => void;
  onUpdatePrayerSettings: (settings: PrayerLocationSettings) => void;
  onCompleteQada: () => void;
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
  onAddSurvivalSquats: (delta: number) => void;
  onStartMeditationTimer: () => void;
  onCancelMeditationTimer: () => void;
  onCompleteSurvivalQuest: (option: SurvivalOption) => void;
  onDeployVitShield: () => void;
  onDeployIronWill: () => void;
  onAddQuest: (params: {
    name: string;
    difficulty: QuestDifficulty;
    isCounter: boolean;
    targetValue: number;
    associatedStat: StatType;
    cadence: QuestCadence;
    dueDate: string | null;
    projectId: string | null;
  }) => void;
  onEditQuest: (
    questId: number,
    patch: {
      name: string;
      difficulty: QuestDifficulty;
      isCounter: boolean;
      targetValue: number;
      associatedStat: StatType;
      cadence: QuestCadence;
      dueDate: string | null;
      projectId: string | null;
    },
  ) => void;
  onReopenQuest: (questId: number) => void;
  onClearCompletedOneTime: () => void;
  onDeleteQuest: (questId: number) => void;
  onToggleQuest: (questId: number) => void;
  onIncrementQuest: (questId: number, delta: number) => void;
}

function getPrayerCompleted(ibadah: IbadahRecord, prayer: PrayerName): boolean {
  switch (prayer) {
    case 'Fajr':
      return ibadah.fajrCompleted;
    case 'Dhuhr':
      return ibadah.dhuhrCompleted;
    case 'Asr':
      return ibadah.asrCompleted;
    case 'Maghrib':
      return ibadah.maghribCompleted;
    case 'Isha':
      return ibadah.ishaCompleted;
  }
}

function IbadahFoundationCard({
  ibadahToday,
  prayerTimes,
  prayerSettings,
  ibadahDebt,
  onTogglePrayer,
  onFinalizeIbadahDay,
  onOpenSettings,
  onCompleteQada,
}: {
  ibadahToday: IbadahRecord;
  prayerTimes: Record<PrayerName, string>;
  prayerSettings: PrayerLocationSettings;
  ibadahDebt: number;
  onTogglePrayer: (prayer: PrayerName) => void;
  onFinalizeIbadahDay: () => void;
  onOpenSettings: () => void;
  onCompleteQada: () => void;
}) {
  const completedCount = countCompletedPrayers(ibadahToday);
  const isFinalized = Boolean(ibadahToday.evaluated);

  return (
    <SystemCard glowTone={ibadahDebt > 0 ? 'red' : 'gold'}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-white">
                Layer 0 · Ibadah Foundation
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#9FB0C2]">
              {prayerSettings.cityLabel} · {PRAYER_METHOD_LABELS[prayerSettings.method]} ·{' '}
              <span className="tabular-num font-semibold text-[#FDE047]">{completedCount}/5</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configure Ibadah prayer location"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#67E8F9] transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Location</span>
          </button>
        </div>

        <SystemProgressBar
          progress={completedCount / 5}
          barTone={completedCount === 5 ? 'green' : 'gold'}
          label="Daily Ibadah prayer completion"
        />

        <div className="divide-y divide-white/[0.06]">
          {PRAYER_NAMES.map((prayer) => {
            const time = prayerTimes[prayer] ?? '--:--';
            const isCompleted = getPrayerCompleted(ibadahToday, prayer);
            return (
              <div
                key={prayer}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div>
                  <p
                    className={`text-sm font-semibold ${
                      isCompleted ? 'text-[#34D399]' : 'text-white'
                    }`}
                  >
                    {prayer}
                  </p>
                  <p className="tabular-num text-xs text-[#9FB0C2]">{time}</p>
                </div>

                <SystemButton
                  glowTone={isCompleted ? 'green' : 'cyan'}
                  disabled={isFinalized}
                  onClick={() => onTogglePrayer(prayer)}
                  aria-label={`${isCompleted ? 'Unmark' : 'Log'} ${prayer} prayer`}
                  className="min-h-[34px] px-3 py-1.5"
                >
                  {isCompleted ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Logged</span>
                    </>
                  ) : (
                    <span>Log</span>
                  )}
                </SystemButton>
              </div>
            );
          })}
        </div>

        <div className="border-t border-white/[0.08] pt-3.5">
          {isFinalized ? (
            <p
              className={`text-center text-xs font-semibold ${
                ibadahToday.qadaRequired === 0 ? 'text-[#34D399]' : 'text-[#FCA5A5]'
              }`}
            >
              {ibadahToday.qadaRequired === 0
                ? 'Day Finalized · All 5/5 Prayers Secured'
                : `Day Finalized · ${ibadahToday.qadaRequired} missed added to Qada Debt`}
            </p>
          ) : (
            <SystemButton
              glowTone={completedCount === 5 ? 'green' : 'gold'}
              variant={completedCount === 5 ? 'solid' : 'subtle'}
              onClick={onFinalizeIbadahDay}
              className="w-full"
            >
              {completedCount === 5
                ? 'Finalize Day (5/5 Secured)'
                : `End Day & Evaluate (${5 - completedCount} Unlogged)`}
            </SystemButton>
          )}
        </div>

        {ibadahDebt > 0 && (
          <div className="flex flex-col gap-3 border-t border-[#EF4444]/30 pt-3.5">
            <div className="flex items-start gap-2.5 text-xs text-[#FCA5A5]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
              <div>
                <p className="font-semibold">Ibadah Debt: {ibadahDebt} Qada Pending</p>
                <p className="mt-0.5 text-[#9FB0C2]">
                  System Shop &amp; Vault remain frozen until all Qada make-up prayers are logged.
                </p>
              </div>
            </div>
            <SystemButton glowTone="gold" variant="solid" onClick={onCompleteQada} className="w-full">
              Log Qada Make-Up Prayer
            </SystemButton>
          </div>
        )}
      </div>
    </SystemCard>
  );
}

function QuestItemRow({
  quest,
  projectTitle,
  onToggle,
  onReopen,
  onEdit,
  onIncrement,
  onDelete,
}: {
  quest: Quest;
  projectTitle: string | null;
  onToggle: () => void;
  onReopen: () => void;
  onEdit: () => void;
  onIncrement: (delta: number) => void;
  onDelete: () => void;
}) {
  const rankBadge =
    quest.difficulty === QuestDifficulty.EASY
      ? { label: 'E-Rank', cls: 'text-[#34D399]' }
      : quest.difficulty === QuestDifficulty.MEDIUM
        ? { label: 'C-Rank', cls: 'text-[#FDE047]' }
        : { label: 'A-Rank', cls: 'text-[#FCA5A5]' };

  const progress = quest.targetValue > 0 ? quest.currentValue / quest.targetValue : 0;
  const cadenceLabel =
    quest.cadence === 'ONCE' ? 'ONE-TIME' : quest.cadence === 'WEEKLY' ? 'WEEKLY' : 'DAILY';

  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tracking-wider">
            <span className={quest.cadence === 'ONCE' ? 'text-[#CBD5E1]' : 'text-[#67E8F9]'}>
              {cadenceLabel}
            </span>
            <span className="text-white/20">·</span>
            <span className={rankBadge.cls}>{rankBadge.label}</span>
            <span className="text-white/20">·</span>
            <span className="tabular-num text-[#FDE047]">+{quest.associatedStat}</span>
          </div>
          <h3
            className={`mt-1 break-words text-sm font-semibold ${
              quest.isCompleted ? 'text-[#34D399] line-through' : 'text-white'
            }`}
          >
            {quest.name}
          </h3>
          {(projectTitle || quest.dueDate) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#9FB0C2]">
              {projectTitle && (
                <span className="inline-flex items-center gap-1 text-[#67E8F9]">
                  <FolderKanban className="h-3 w-3" aria-hidden="true" />
                  <span className="max-w-[180px] truncate">{projectTitle}</span>
                </span>
              )}
              {quest.dueDate && (
                <span className="tabular-num inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  <span>Due {quest.dueDate}</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit task ${quest.name}`}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#677B8E] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete task ${quest.name}`}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#677B8E] transition-colors hover:bg-[#EF4444]/15 hover:text-[#FCA5A5]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3">
        {quest.isCompleted ? (
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34D399]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cleared</span>
            </p>
            <button
              type="button"
              onClick={onReopen}
              aria-label={`Undo completion for ${quest.name}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/10 bg-[#0B121B] px-2.5 py-1 text-[11px] font-medium text-[#9FB0C2] hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Undo</span>
            </button>
          </div>
        ) : !quest.isCounter ? (
          <SystemButton
            glowTone="cyan"
            onClick={onToggle}
            aria-label={`Complete task ${quest.name}`}
            className="w-full"
          >
            Complete Task
          </SystemButton>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-num text-xs font-semibold text-[#E6EEF5]">
                Progress: {quest.currentValue} / {quest.targetValue}
              </span>
              <div className="flex items-center gap-1.5">
                <SystemButton
                  glowTone="gray"
                  onClick={() => onIncrement(-1)}
                  aria-label={`Decrement ${quest.name} by 1`}
                  className="min-h-[32px] px-2.5 py-1"
                >
                  -1
                </SystemButton>
                <SystemButton
                  glowTone="cyan"
                  onClick={() => onIncrement(1)}
                  aria-label={`Increment ${quest.name} by 1`}
                  className="min-h-[32px] px-2.5 py-1"
                >
                  +1
                </SystemButton>
                <SystemButton
                  glowTone="cyan"
                  onClick={() => onIncrement(10)}
                  aria-label={`Increment ${quest.name} by 10`}
                  className="min-h-[32px] px-2.5 py-1"
                >
                  +10
                </SystemButton>
              </div>
            </div>
            <SystemProgressBar progress={progress} label={`${quest.name} progress`} />
          </div>
        )}
      </div>
    </div>
  );
}

function QuestFormDialog({
  initialQuest,
  dungeons,
  onDismiss,
  onConfirm,
}: {
  initialQuest: Quest | null;
  dungeons: DungeonProject[];
  onDismiss: () => void;
  onConfirm: (params: {
    name: string;
    difficulty: QuestDifficulty;
    isCounter: boolean;
    targetValue: number;
    associatedStat: StatType;
    cadence: QuestCadence;
    dueDate: string | null;
    projectId: string | null;
  }) => void;
}) {
  const [name, setName] = useState(initialQuest?.name ?? '');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>(
    initialQuest?.difficulty ?? QuestDifficulty.EASY,
  );
  const [cadence, setCadence] = useState<QuestCadence>(initialQuest?.cadence ?? 'ONCE');
  const [isCounter, setIsCounter] = useState(initialQuest?.isCounter ?? false);
  const [targetValue, setTargetValue] = useState(String(initialQuest?.targetValue ?? 5));
  const [associatedStat, setAssociatedStat] = useState<StatType>(
    initialQuest?.associatedStat ?? StatType.INT,
  );
  const [dueDate, setDueDate] = useState(initialQuest?.dueDate ?? '');
  const [projectId, setProjectId] = useState(initialQuest?.projectId ?? '');

  const activeDungeons = dungeons.filter((d) => !d.isCleared || d.id === projectId);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const parsedTarget = Math.max(1, parseInt(targetValue, 10) || 1);
    onConfirm({
      name: trimmed,
      difficulty,
      isCounter,
      targetValue: parsedTarget,
      associatedStat,
      cadence,
      dueDate: dueDate.trim() || null,
      projectId: projectId || null,
    });
  };

  return (
    <SystemDialog
      title={initialQuest ? 'Edit Task / Quest' : 'Create Task / Quest'}
      subtitle="Add a One-Time to-do, Daily habit, or Weekly goal"
      onDismiss={onDismiss}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="quest-name-input" className="text-xs font-medium text-[#CBD5E1]">
            Task / Quest Objective
          </label>
          <input
            id="quest-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Follow up with client or Read 20 Pages"
            autoFocus
            className="w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-medium text-[#CBD5E1]">Schedule</legend>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'ONCE', label: 'One-Time' },
                { id: 'DAILY', label: 'Daily' },
                { id: 'WEEKLY', label: 'Weekly' },
              ] as const
            ).map((cad) => (
              <button
                key={cad.id}
                type="button"
                onClick={() => setCadence(cad.id)}
                className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                  cadence === cad.id
                    ? 'border-[#22D3EE]/60 bg-[#153142] text-[#67E8F9]'
                    : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                }`}
              >
                {cad.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="quest-project-select" className="text-xs font-medium text-[#CBD5E1]">
              Link to Project (Optional)
            </label>
            <select
              id="quest-project-select"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
            >
              <option value="">Standalone Task</option>
              {activeDungeons.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="quest-due-input" className="text-xs font-medium text-[#CBD5E1]">
              Due Date (Optional)
            </label>
            <input
              id="quest-due-input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-num rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-medium text-[#CBD5E1]">Difficulty Rank</legend>
          <div className="grid grid-cols-3 gap-2">
            {Object.values(QuestDifficulty).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  difficulty === diff
                    ? 'border-[#22D3EE]/60 bg-[#153142] text-[#67E8F9]'
                    : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-medium text-[#CBD5E1]">Reward Attribute</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {Object.values(StatType).map((stat) => (
              <button
                key={stat}
                type="button"
                onClick={() => setAssociatedStat(stat)}
                className={`cursor-pointer rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                  associatedStat === stat
                    ? 'border-[#22D3EE]/60 bg-[#153142] text-[#67E8F9]'
                    : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
                }`}
              >
                {stat}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-medium text-[#CBD5E1]">Tracking Type</legend>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsCounter(false)}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                !isCounter
                  ? 'border-[#22D3EE]/60 bg-[#153142] text-[#67E8F9]'
                  : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
              }`}
            >
              Single Checkbox
            </button>
            <button
              type="button"
              onClick={() => setIsCounter(true)}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                isCounter
                  ? 'border-[#22D3EE]/60 bg-[#153142] text-[#67E8F9]'
                  : 'border-white/10 bg-[#0B121B] text-[#9FB0C2] hover:text-white'
              }`}
            >
              Incremental Counter
            </button>
          </div>
        </fieldset>

        {isCounter && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="quest-target-input" className="text-xs font-medium text-[#CBD5E1]">
              Target Goal (Times / Min / Reps)
            </label>
            <input
              id="quest-target-input"
              type="text"
              inputMode="numeric"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value.replace(/\D/g, ''))}
              className="tabular-num w-full rounded-lg border border-white/12 bg-[#070C13] px-3.5 py-2.5 text-sm text-white focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
        )}

        <div className="mt-2 flex justify-end gap-2">
          <SystemButton glowTone="gray" onClick={onDismiss}>
            Cancel
          </SystemButton>
          <SystemButton
            type="submit"
            glowTone="cyan"
            variant="solid"
            disabled={name.trim().length === 0}
          >
            {initialQuest ? 'Save Changes' : 'Create Task'}
          </SystemButton>
        </div>
      </form>
    </SystemDialog>
  );
}

export function QuestScreen({
  quests,
  dungeons,
  ibadahToday,
  prayerTimes,
  prayerSettings,
  ibadahDebt,
  dailyCoreToday,
  profile,
  strStat,
  userGold,
  stepProgression,
  raidBailouts,
  penaltyZone,
  perks,
  rpgBuffs,
  mandatoryCoreIds,
  activeTimers,
  coachingMode,
  ibadahEnabled,
  onOpenSettings,
  onTogglePrayer,
  onFinalizeIbadahDay,
  onUpdatePrayerSettings,
  onCompleteQada,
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
  onAddSurvivalSquats,
  onStartMeditationTimer,
  onCancelMeditationTimer,
  onCompleteSurvivalQuest,
  onDeployVitShield,
  onDeployIronWill,
  onAddQuest,
  onEditQuest,
  onReopenQuest,
  onClearCompletedOneTime,
  onDeleteQuest,
  onToggleQuest,
  onIncrementQuest,
}: QuestScreenProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [showLocationDialog, setShowLocationDialog] = useState(false);
  const [quickTaskDraft, setQuickTaskDraft] = useState('');
  const [cadenceFilter, setCadenceFilter] = useState<'ALL' | QuestCadence>('ALL');

  const penaltyLockoutActive = isExtendedLockoutActive(penaltyZone);
  const schedule = computeBiologicalSchedule(
    profile.bedtime,
    profile.sleepHours,
    penaltyLockoutActive,
  );

  const projectTitleById = new Map(dungeons.map((d) => [d.id, d.title]));
  const filteredQuests = quests.filter((q) => {
    if (cadenceFilter === 'ALL') return true;
    const effective = q.cadence ?? 'DAILY';
    return effective === cadenceFilter;
  });
  const completedOneTimeCount = quests.filter((q) => q.cadence === 'ONCE' && q.isCompleted).length;

  const handleInlineQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickTaskDraft.trim();
    if (!cleaned) return;
    onAddQuest({
      name: cleaned,
      difficulty: QuestDifficulty.EASY,
      isCounter: false,
      targetValue: 1,
      associatedStat: StatType.INT,
      cadence: cadenceFilter === 'ALL' ? 'ONCE' : cadenceFilter,
      dueDate: null,
      projectId: null,
    });
    setQuickTaskDraft('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Dark Fantasy RPG Quest Board Banner Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#67E8F9]">
            QUESTS · DAILY MANDATES
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-wide text-white sm:text-3xl">
            QUEST BOARD AWAITS, <span className="text-[#22D3EE]">HUNTER.</span>
          </h1>
        </div>

        <SystemButton
          glowTone="cyan"
          variant="solid"
          onClick={() => setShowAddDialog(true)}
          aria-label="Add Quest"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Quest</span>
        </SystemButton>
      </header>

      {/* Penalty Zone Alert Banner (Strict Hunter mode only) */}
      {coachingMode === 'STRICT_SYSTEM' && (
        <PenaltyZoneCard
          penaltyZone={penaltyZone}
          currentGold={userGold}
          morningBootWindowLabel={`${schedule.wakeUp} – ${schedule.morningBootEnd}`}
          survivalSquatTarget={perks.survivalSquatTarget}
          survivalMeditationSeconds={perks.survivalMeditationSeconds}
          vitDetoxSpeedBonusPercent={perks.vitDetoxSpeedBonusPercent}
          vitAvailableShields={perks.vitAvailableShields}
          ironWillCharges={rpgBuffs.ironWillCharges}
          meditationTimer={activeTimers.meditation}
          onAddSquats={onAddSurvivalSquats}
          onStartMeditationTimer={onStartMeditationTimer}
          onCancelMeditationTimer={onCancelMeditationTimer}
          onCompleteSurvival={onCompleteSurvivalQuest}
          onDeployVitShield={onDeployVitShield}
          onDeployIronWill={onDeployIronWill}
        />
      )}

      {/* Desktop 2-Column Command Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left (7/12): Layer 1 Mandatory Core + Optional Biological Buffs */}
        <div className="lg:col-span-7">
          <Layer1CoreQuestsCard
            record={dailyCoreToday}
            profile={profile}
            strStat={strStat}
            intFocusMultiplier={perks.intFocusMultiplier}
            calisthenicsRestSeconds={perks.calisthenicsRestSeconds}
            goldRushActive={rpgBuffs.goldRushActive}
            mandatoryCoreIds={mandatoryCoreIds}
            stepProgression={stepProgression}
            raidBailouts={raidBailouts}
            isPenaltyExtendedLockout={penaltyLockoutActive}
            sunlightTimer={activeTimers.sunlight}
            onSetSkyCondition={onSetSkyCondition}
            onStartSunlightTimer={onStartSunlightTimer}
            onCancelSunlightTimer={onCancelSunlightTimer}
            onCompleteSunlight={onCompleteSunlight}
            onLogHydration={onLogHydration}
            onLogEarlyCaffeine={onLogEarlyCaffeine}
            onCompleteCaffeineBuffer={onCompleteCaffeineBuffer}
            onCompleteCalisthenics={onCompleteCalisthenics}
            onLogSteps={onLogSteps}
            onStartDeepRaid={onStartDeepRaid}
            onCompleteMorningBoot={onCompleteMorningBoot}
            onToggleAmberMode={onToggleAmberMode}
            onCompleteWarmLight={onCompleteWarmLight}
            onCompleteSleepWindow={onCompleteSleepWindow}
            onToggleGrayscaleMode={onToggleGrayscaleMode}
            onCompleteShutdownCurfew={onCompleteShutdownCurfew}
            onFinalizeDailyCoreDay={onFinalizeDailyCoreDay}
          />
        </div>

        {/* Right (5/12): Layer 0 Ibadah (when enabled) + Layer 2 Custom Quests */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {ibadahEnabled ? (
            <IbadahFoundationCard
              ibadahToday={ibadahToday}
              prayerTimes={prayerTimes}
              prayerSettings={prayerSettings}
              ibadahDebt={ibadahDebt}
              onTogglePrayer={onTogglePrayer}
              onFinalizeIbadahDay={onFinalizeIbadahDay}
              onOpenSettings={() => setShowLocationDialog(true)}
              onCompleteQada={onCompleteQada}
            />
          ) : (
            <SystemCard glowTone="gray">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Moon className="mt-0.5 h-4 w-4 shrink-0 text-[#677B8E]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-sm font-bold text-white">
                      Layer 0 · Ibadah Paused
                    </h2>
                    <p className="mt-0.5 text-xs text-[#9FB0C2]">
                      On hold while you focus on your primary mission. Resume anytime in Settings.
                    </p>
                  </div>
                </div>
                <SystemButton
                  glowTone="gray"
                  onClick={onOpenSettings}
                  className="min-h-[34px] shrink-0 px-3 py-1 text-xs"
                >
                  Resume
                </SystemButton>
              </div>
            </SystemCard>
          )}

          <SystemCard glowTone="cyan">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Personal Tasks &amp; Habits
                </h2>
                <p className="mt-0.5 text-xs text-[#9FB0C2]">
                  One-Time to-dos, Daily &amp; Weekly quests — edit or add anytime
                </p>
              </div>
              <Sparkles className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            </div>

            {/* 1-Line Inline Quick-Add Bar */}
            <form onSubmit={handleInlineQuickAdd} className="mt-3.5 flex gap-2">
              <input
                type="text"
                aria-label="Quick add a task"
                value={quickTaskDraft}
                onChange={(e) => setQuickTaskDraft(e.target.value)}
                placeholder="Type a task and press Enter..."
                className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#070C13] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
              <SystemButton
                type="submit"
                glowTone="cyan"
                variant="solid"
                disabled={quickTaskDraft.trim().length === 0}
                className="min-h-[36px] px-3 py-1.5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </SystemButton>
            </form>

            {/* Cadence Filter Strip + Clear Done */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Filter tasks by schedule">
                {(
                  [
                    { id: 'ALL', label: `All (${quests.length})` },
                    { id: 'ONCE', label: 'One-Time' },
                    { id: 'DAILY', label: 'Daily' },
                    { id: 'WEEKLY', label: 'Weekly' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCadenceFilter(item.id)}
                    aria-pressed={cadenceFilter === item.id}
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      cadenceFilter === item.id
                        ? 'border-[#22D3EE]/60 bg-[#153142] text-[#67E8F9]'
                        : 'border-white/10 bg-[#0A111A] text-[#9FB0C2] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {completedOneTimeCount > 0 && (
                <button
                  type="button"
                  onClick={onClearCompletedOneTime}
                  className="cursor-pointer text-[11px] font-medium text-[#9FB0C2] underline-offset-4 hover:text-white hover:underline"
                >
                  Clear {completedOneTimeCount} done
                </button>
              )}
            </div>

            <div className="my-4">
              <SystemDivider glowTone="gray" />
            </div>

            {filteredQuests.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-xs text-[#9FB0C2]">
                  {quests.length === 0
                    ? 'No tasks added yet. Type one above or open full options.'
                    : 'No tasks match this filter.'}
                </p>
                <SystemButton
                  glowTone="cyan"
                  onClick={() => setShowAddDialog(true)}
                  className="mt-3"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Task with Options</span>
                </SystemButton>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {filteredQuests.map((quest) => (
                  <QuestItemRow
                    key={quest.id}
                    quest={quest}
                    projectTitle={quest.projectId ? projectTitleById.get(quest.projectId) ?? null : null}
                    onToggle={() => onToggleQuest(quest.id)}
                    onReopen={() => onReopenQuest(quest.id)}
                    onEdit={() => setEditingQuest(quest)}
                    onIncrement={(delta) => onIncrementQuest(quest.id, delta)}
                    onDelete={() => onDeleteQuest(quest.id)}
                  />
                ))}
              </div>
            )}
          </SystemCard>
        </div>
      </div>

      {(showAddDialog || editingQuest) && (
        <QuestFormDialog
          initialQuest={editingQuest}
          dungeons={dungeons}
          onDismiss={() => {
            setShowAddDialog(false);
            setEditingQuest(null);
          }}
          onConfirm={(params) => {
            if (editingQuest) {
              onEditQuest(editingQuest.id, params);
            } else {
              onAddQuest(params);
            }
            setShowAddDialog(false);
            setEditingQuest(null);
          }}
        />
      )}

      {showLocationDialog && (
        <IbadahSettingsDialog
          settings={prayerSettings}
          onDismiss={() => setShowLocationDialog(false)}
          onSave={(next) => {
            onUpdatePrayerSettings(next);
            setShowLocationDialog(false);
          }}
        />
      )}
    </div>
  );
}
