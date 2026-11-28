import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  Clock,
  Coffee,
  Coins,
  Droplets,
  Dumbbell,
  Eye,
  Flame,
  Heart,
  Moon,
  ScrollText,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunset,
  Wind,
} from 'lucide-react';
import {
  ActiveBuffsInventory,
  ActiveStatPerks,
  BiomarkerAssessment,
  CharacterStats,
  DailyCoreRecord,
  HunterProfile,
  PenaltyZoneState,
  StepProgressionState,
  StreakState,
  SystemHistoryEvent,
} from '../types/system';
import { getHunterRank, getXpRequiredForLevel } from '../logic/systemEngine';
import {
  ACTIVITY_LEVEL_LABELS,
  BLUEPRINT_DEFAULTS,
  CLIMATE_LABELS,
  computeAdjustedHydrationPlan,
  computeBiologicalSchedule,
} from '../logic/profileEngine';
import { isExtendedLockoutActive } from '../logic/penaltyEngine';
import { build28DayConsistencyGrid } from '../logic/systemOsEngine';
import {
  OctagonalLevelBadge,
  SystemButton,
  SystemCard,
  SystemDialog,
  SystemDivider,
  SystemProgressBar,
} from '../components/SystemComponents';
import { BiomarkerRankCard } from '../components/BiomarkerRankCard';
import { SystemHistoryCard } from '../components/SystemHistoryCard';
import shadowCrestImg from '../assets/images/shadow_monarch_crest_1795812024269.jpg';

interface StatusScreenProps {
  stats: CharacterStats;
  profile: HunterProfile;
  dailyCoreToday: DailyCoreRecord;
  stepProgression: StepProgressionState;
  penaltyZone: PenaltyZoneState;
  historyLog: SystemHistoryEvent[];
  biomarkers: BiomarkerAssessment;
  perks: ActiveStatPerks;
  rpgBuffs: ActiveBuffsInventory;
  streak: StreakState;
  todayStr: string;
  onOpenCalibration: () => void;
  onSaveBiomarkers: (next: BiomarkerAssessment) => void;
}

interface BuffSlotItem {
  id: string;
  label: string;
  detail: string;
  active: boolean;
  icon: typeof Shield;
}

export function StatusScreen({
  stats,
  profile,
  dailyCoreToday,
  stepProgression,
  penaltyZone,
  historyLog,
  biomarkers,
  perks,
  rpgBuffs,
  streak,
  todayStr,
  onOpenCalibration,
  onSaveBiomarkers,
}: StatusScreenProps) {
  const [selectedBuffId, setSelectedBuffId] = useState<string | null>(null);
  const [showRecordsModal, setShowRecordsModal] = useState<boolean>(false);

  const rank = getHunterRank(stats.level);
  const xpNeeded = getXpRequiredForLevel(stats.level);
  const xpProgress = xpNeeded > 0 ? stats.xp / xpNeeded : 0;
  const inGoldDebt = stats.gold < 0;

  const penaltyLockoutActive = isExtendedLockoutActive(penaltyZone);
  const hydration = useMemo(
    () => computeAdjustedHydrationPlan(profile.weightKg, profile.activityLevel, profile.climate),
    [profile.weightKg, profile.activityLevel, profile.climate],
  );
  const schedule = useMemo(
    () => computeBiologicalSchedule(profile.bedtime, profile.sleepHours, penaltyLockoutActive),
    [profile.bedtime, profile.sleepHours, penaltyLockoutActive],
  );
  const grid28 = useMemo(
    () => build28DayConsistencyGrid(streak.clearedDates, todayStr),
    [streak.clearedDates, todayStr],
  );

  const shadowCloakActive = Boolean(rpgBuffs.shadowCloakUntil && rpgBuffs.shadowCloakUntil > Date.now());

  const buffSlots: BuffSlotItem[] = [
    {
      id: 'iron-will',
      label: 'Iron Will',
      detail:
        rpgBuffs.ironWillCharges > 0
          ? `${rpgBuffs.ironWillCharges} charge(s) ready — absorbs Penalty Zone & saves streak.`
          : 'Not owned. Acquire in System Shop → Special.',
      active: rpgBuffs.ironWillCharges > 0,
      icon: ShieldCheck,
    },
    {
      id: 'gold-rush',
      label: 'Gold Rush',
      detail: rpgBuffs.goldRushActive
        ? 'Active! Doubles (2x) Focus Gold on your next Deep Raid.'
        : 'Inactive. Acquire Gold Rush Elixir in System Shop.',
      active: rpgBuffs.goldRushActive,
      icon: Coins,
    },
    {
      id: 'hunters-focus',
      label: "Hunter's Focus",
      detail: rpgBuffs.huntersFocusActive
        ? 'Active! +50% Bonus XP on your next Dungeon Gate clear.'
        : "Inactive. Acquire Hunter's Focus Scroll in System Shop.",
      active: rpgBuffs.huntersFocusActive,
      icon: Sparkles,
    },
    {
      id: 'shadow-cloak',
      label: 'Shadow Cloak',
      detail: shadowCloakActive
        ? 'Active 24h Aura! Extra -10% Store Tax discount active.'
        : 'Inactive. Acquire Shadow Cloak (Lvl 2+) in System Shop.',
      active: shadowCloakActive,
      icon: Shield,
    },
    {
      id: 'sunlight',
      label: 'Solar Cortisol (C1)',
      detail: dailyCoreToday.c1Completed
        ? 'Active today! Morning sunlight secured.'
        : 'Log Morning Sunlight in Quests to activate.',
      active: dailyCoreToday.c1Completed,
      icon: Sun,
    },
    {
      id: 'hydration',
      label: 'Electrolyte Prime (C2)',
      detail: dailyCoreToday.c2Completed
        ? 'Active today! Morning 20% + Mineral Salt secured.'
        : 'Log Morning Hydration + Salt in Quests.',
      active: dailyCoreToday.c2Completed,
      icon: Droplets,
    },
    {
      id: 'caffeine',
      label: 'Adenosine Clear (C3)',
      detail: dailyCoreToday.c3Completed
        ? 'Active today! 90m caffeine delay honored.'
        : 'Wait 90m after wake-up to clear Caffeine Buffer.',
      active: dailyCoreToday.c3Completed,
      icon: Coffee,
    },
    {
      id: 'morning-boot',
      label: 'Morning Shield (F2)',
      detail: dailyCoreToday.f2Completed
        ? 'Active today! Screen-free Morning Boot completed.'
        : 'Complete Morning Boot Shield in Quests.',
      active: dailyCoreToday.f2Completed,
      icon: Flame,
    },
    {
      id: 'warm-light',
      label: 'Melatonin Guard (R1)',
      detail: dailyCoreToday.r1Completed
        ? 'Active tonight! Warm amber transition confirmed.'
        : 'Confirm Warm Light Transition (-90m before bed).',
      active: dailyCoreToday.r1Completed,
      icon: Sunset,
    },
    {
      id: 'curfew',
      label: 'Curfew Seal (R3)',
      detail: dailyCoreToday.r3Completed
        ? 'Active tonight! PC & phone curfew verified.'
        : 'Verify Night Shutdown Curfew in Quests.',
      active: dailyCoreToday.r3Completed,
      icon: Moon,
    },
  ];

  const activeBuffCount = buffSlots.filter((b) => b.active).length;
  const selectedBuff = buffSlots.find((b) => b.id === selectedBuffId) ?? null;

  const statPlates = [
    {
      code: 'STR',
      name: 'Strength',
      value: stats.str,
      icon: Dumbbell,
      perk:
        perks.survivalSquatReduction > 0
          ? `Survival Squats reduced to ${perks.survivalSquatTarget} (-${perks.survivalSquatReduction})`
          : 'Survival Squats: 100 · Calisthenics rep scaling',
    },
    {
      code: 'INT',
      name: 'Intelligence',
      value: stats.intel,
      icon: Brain,
      perk: `${perks.intFocusMultiplier}x Deep Raid Focus Gold & XP rate`,
    },
    {
      code: 'AGI',
      name: 'Agility',
      value: stats.agi,
      icon: Wind,
      perk: `Calisthenics rest: ${perks.calisthenicsRestSeconds}s (+${perks.agiPaceBonusPercent}% pace)`,
    },
    {
      code: 'VIT',
      name: 'Vitality',
      value: stats.vit,
      icon: Heart,
      perk: `Shields ${perks.vitAvailableShields}/${perks.vitMaxShields} · Meditation ${Math.round(perks.survivalMeditationSeconds / 60)}m`,
    },
    {
      code: 'SEN',
      name: 'Sense',
      value: stats.sen,
      icon: Eye,
      perk: `-${perks.senGoldTaxDiscountPercent}% Store Tax · ${perks.senFreeDistractionMinutesPerDay}m Free/Day`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Top Hunter Identity Card (Faithful to Dark Fantasy RPG Status Reference) */}
      <section
        className={`rpg-panel rpg-hero-frame rounded-xl p-5 sm:p-6 ${
          penaltyZone.isActive ? 'rpg-panel-red' : 'rpg-panel-cyan'
        }`}
      >
        <div className="flex flex-row items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider">
              <span className="text-[#67E8F9]">{stats.equippedTitle}</span>
              <span className="text-white/25">·</span>
              <span className="text-[#9FB0C2]">{rank}</span>
            </div>
            <h1 className="font-display mt-1 truncate text-2xl font-bold tracking-wide text-white sm:text-4xl">
              {profile.hunterName}
            </h1>
            <p className="mt-1 text-xs text-[#9FB0C2]">
              {profile.weightKg} kg · {ACTIVITY_LEVEL_LABELS[profile.activityLevel].split(' ')[0]} ·{' '}
              {CLIMATE_LABELS[profile.climate].split(' ')[0]} ·{' '}
              <span className="tabular-num text-[#67E8F9]">{streak.currentStreak}d Streak</span>
            </p>

            {penaltyZone.isActive && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FCA5A5]">
                <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                <span>Penalty Zone Active — clear Survival Quest in Quests</span>
              </p>
            )}
          </div>

          {/* Hooded Shadow Monarch Crest Emblem */}
          <div className="flex shrink-0 items-center">
            <div className="h-16 w-16 overflow-hidden rounded-xl border border-[#22D3EE]/35 bg-[#0A131F] shadow-[0_8px_24px_rgba(0,0,0,0.65)] sm:h-24 sm:w-24">
              <img
                src={shadowCrestImg}
                alt="Shadow Monarch Crest"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Octagonal Level Badge + Glowing Cyan Mana EXP Bar */}
        <div className="mt-4 flex flex-row items-center gap-4 sm:mt-5">
          <OctagonalLevelBadge level={stats.level} size={72} />

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <div>
                <p className="font-display text-base font-bold text-white">Level {stats.level}</p>
                <p className="text-[11px] text-[#9FB0C2]">Progress EXP</p>
              </div>
              <p className="tabular-num text-xs font-semibold text-[#E6EEF5]">
                {stats.xp} / {xpNeeded} EXP
              </p>
            </div>
            <SystemProgressBar
              progress={xpProgress}
              barTone={penaltyZone.isActive ? 'red' : 'cyan'}
              heightClass="h-2.5"
              label="Hunter experience progress"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="tabular-num text-[#9FB0C2]">
                {Math.max(0, xpNeeded - stats.xp)} EXP to Level {stats.level + 1}
              </span>
              <span
                className={`tabular-num inline-flex items-center gap-1.5 font-display text-sm font-bold ${
                  inGoldDebt ? 'text-[#FCA5A5]' : 'text-[#FDE047]'
                }`}
              >
                <Coins className="h-4 w-4 text-[#EAB308]" aria-hidden="true" />
                <span>GOLD (G): {stats.gold}</span>
              </span>
            </div>
          </div>
        </div>

        <SystemDivider glowTone="cyan" className="my-5" />

        {/* Active Buffs Icon Grid (Matching Reference 2-Row Square Slot Grid) */}
        <div>
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#CBD5E1]">
              Active Buffs:{' '}
              <span className={activeBuffCount > 0 ? 'text-[#67E8F9]' : 'text-[#677B8E]'}>
                {activeBuffCount > 0 ? `${activeBuffCount} Active` : 'None'}
              </span>
            </span>
            <span className="text-[11px] text-[#677B8E]">Tap icon for details</span>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {buffSlots.map((slot) => {
              const Icon = slot.icon;
              const isSelected = selectedBuffId === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setSelectedBuffId(isSelected ? null : slot.id)}
                  title={`${slot.label}: ${slot.detail}`}
                  aria-label={`${slot.label} (${slot.active ? 'Active' : 'Inactive'})`}
                  className={`flex aspect-square cursor-pointer items-center justify-center rounded-lg transition-all ${
                    slot.active ? 'rpg-buff-slot-active text-[#67E8F9]' : 'rpg-buff-slot text-[#677B8E]'
                  } ${isSelected ? 'ring-2 ring-[#22D3EE]' : ''}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {selectedBuff && (
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B121C] px-3.5 py-2 text-xs">
              <div>
                <span
                  className={`font-semibold ${
                    selectedBuff.active ? 'text-[#67E8F9]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {selectedBuff.label}
                </span>
                <span className="mx-2 text-white/20">·</span>
                <span className="text-[#9FB0C2]">{selectedBuff.detail}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main 2-Column RPG Attributes + Consistency & Schedule */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left (7/12): Carved Metallic Stat Plates + RECORDS Button */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <SystemCard glowTone="cyan">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Hunter Attributes</h2>
                <p className="mt-0.5 text-xs text-[#9FB0C2]">
                  Every attribute unlocks real mechanical perks across raids, survival, and shop
                </p>
              </div>
              <Activity className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            </div>

            <SystemDivider glowTone="gray" className="my-4" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {statPlates.map((plate, idx) => {
                const Icon = plate.icon;
                const isCapstone = idx === statPlates.length - 1;
                return (
                  <div
                    key={plate.code}
                    className={`rpg-stat-plate flex flex-col justify-between gap-2.5 rounded-xl p-4 ${
                      isCapstone ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#22D3EE]/30 bg-[#0C1824] text-[#67E8F9]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold tracking-wider text-white">
                            {plate.code}
                          </p>
                          <p className="text-[11px] text-[#9FB0C2]">{plate.name}</p>
                        </div>
                      </div>
                      <span className="tabular-num font-display text-3xl font-bold text-[#67E8F9]">
                        {plate.value}
                      </span>
                    </div>
                    <p className="border-t border-white/[0.06] pt-2 text-[11px] font-medium text-[#6EE7B7]">
                      {plate.perk}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <SystemButton
                glowTone="cyan"
                onClick={() => setShowRecordsModal(true)}
                className="flex-1"
              >
                <ScrollText className="h-4 w-4" aria-hidden="true" />
                <span>RECORDS ({historyLog.length})</span>
              </SystemButton>
              <SystemButton glowTone="gray" onClick={onOpenCalibration}>
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Calibrate</span>
              </SystemButton>
            </div>
          </SystemCard>

          {/* 28-Day Discipline Consistency Grid */}
          <SystemCard glowTone="gray">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  28-Day Consistency Ledger
                </h2>
                <p className="mt-0.5 text-xs text-[#9FB0C2]">
                  Current Streak:{' '}
                  <strong className="tabular-num text-[#67E8F9]">
                    {streak.currentStreak} days
                  </strong>{' '}
                  · Best:{' '}
                  <strong className="tabular-num text-[#FDE047]">{streak.bestStreak} days</strong>
                </p>
              </div>
              <Flame className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1.5 sm:grid-cols-14">
              {grid28.map((cell) => (
                <div
                  key={cell.date}
                  title={`${cell.date}: ${cell.cleared ? 'Mandatory Core Cleared' : 'Not finalized / missed'}`}
                  className={`flex aspect-square items-center justify-center rounded-md border text-[10px] font-semibold ${
                    cell.cleared
                      ? 'border-[#10B981]/65 bg-[#10B981]/25 text-[#6EE7B7]'
                      : cell.isToday
                        ? 'border-[#22D3EE]/70 bg-[#122637] text-[#67E8F9]'
                        : 'border-white/[0.07] bg-[#0B121B] text-[#677B8E]'
                  }`}
                >
                  {cell.date.slice(8)}
                </div>
              ))}
            </div>
          </SystemCard>
        </div>

        {/* Right (5/12): Adjusted Biological Blueprint & Circadian Schedule */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <SystemCard glowTone={penaltyLockoutActive ? 'red' : 'gray'}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Biological Blueprint</h2>
                <p className="mt-0.5 text-xs text-[#9FB0C2]">
                  Adjusted for {profile.weightKg} kg · {profile.activityLevel.toLowerCase()} ·{' '}
                  {profile.climate.toLowerCase().replace('_', ' ')}
                </p>
              </div>
              <Clock
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  penaltyLockoutActive ? 'text-[#EF4444]' : 'text-[#22D3EE]'
                }`}
                aria-hidden="true"
              />
            </div>

            <SystemDivider glowTone="gray" className="my-4" />

            {/* Adjusted Hydration Breakdown */}
            <div className="grid grid-cols-2 gap-4 pb-4">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#9FB0C2]">
                  <Droplets className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  <span>Daily Hydration</span>
                </div>
                <p className="tabular-num font-display mt-1 text-2xl font-bold text-[#34D399]">
                  {hydration.dailyTotalMl} ml
                </p>
                <p className="tabular-num mt-0.5 text-[11px] text-[#677B8E]">
                  Base {hydration.baseMl} + {hydration.activityBonusMl} act +{' '}
                  {hydration.climateBonusMl} clim
                </p>
              </div>

              <div className="border-l border-white/[0.08] pl-4">
                <p className="text-[11px] font-medium text-[#9FB0C2]">Morning Target (20%)</p>
                <p className="tabular-num font-display mt-1 text-2xl font-bold text-[#34D399]">
                  {hydration.morningTargetMl} ml
                </p>
                <p className="mt-0.5 text-[11px] text-[#677B8E]">+ pinch of mineral salt</p>
              </div>
            </div>

            <div className="divide-y divide-white/[0.06] border-t border-white/[0.08] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9FB0C2]">Wake-Up</span>
                <span className="tabular-num font-semibold text-white">{schedule.wakeUp}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9FB0C2]">Caffeine Unlock (+90m)</span>
                <span className="tabular-num font-semibold text-white">
                  {schedule.caffeineUnlock}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className={penaltyLockoutActive ? 'font-medium text-[#FCA5A5]' : 'text-[#9FB0C2]'}>
                  Morning Boot ({schedule.morningBootHours}h)
                </span>
                <span
                  className={`tabular-num font-semibold ${
                    penaltyLockoutActive ? 'text-[#EF4444]' : 'text-[#67E8F9]'
                  }`}
                >
                  {schedule.wakeUp} – {schedule.morningBootEnd}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9FB0C2]">Warm Light (-90m)</span>
                <span className="tabular-num font-semibold text-[#FDE047]">
                  {schedule.warmLightStart}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9FB0C2]">Shutdown Curfew (-45m)</span>
                <span className="tabular-num font-semibold text-[#FDE047]">
                  {schedule.shutdownCurfew}{' '}
                  <span className="text-[11px] text-[#FCA5A5]">(PC {schedule.pcLockout})</span>
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9FB0C2]">Sleep Window</span>
                <span className="tabular-num font-semibold text-white">
                  {schedule.bedtime} ({profile.sleepHours}h)
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-xs text-[#9FB0C2]">
              <span>
                Step Target:{' '}
                <strong className="tabular-num text-white">
                  {stepProgression.currentTargetSteps.toLocaleString()}
                </strong>{' '}
                → {BLUEPRINT_DEFAULTS.OPTIMAL_STEP_BASELINE.toLocaleString()}
              </span>
              <span>
                Whitelist:{' '}
                <strong className="tabular-num text-[#FDE047]">
                  {profile.emergencyContacts.length}
                </strong>
              </span>
            </div>
          </SystemCard>
        </div>
      </div>

      {/* RECORDS Modal: System History Ledger + Real-World Biomarker Ranks */}
      {showRecordsModal && (
        <SystemDialog
          title="Hunter Records"
          subtitle="System activity ledger & real-world biomarker rankings"
          onDismiss={() => setShowRecordsModal(false)}
        >
          <div className="flex flex-col gap-5">
            <SystemHistoryCard historyLog={historyLog} />
            <BiomarkerRankCard biomarkers={biomarkers} onSaveBiomarkers={onSaveBiomarkers} />
          </div>
        </SystemDialog>
      )}
    </div>
  );
}
