import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coffee,
  Droplets,
  Moon,
  Pencil,
  Shield,
  Sparkles,
  Sunrise,
  Swords,
  X,
} from 'lucide-react';
import {
  DailyCoreRecord,
  DetectedSleepSession,
  DungeonProject,
  HunterProfile,
  IbadahRecord,
  PrayerName,
} from '../types/system';
import {
  buildAwakeningBriefing,
  formatTime12hFromMs,
  formatTime24hFromMs,
} from '../logic/sleepWakeEngine';
import { SystemButton, SystemDivider } from './SystemComponents';

interface SystemAwakeningModalProps {
  session: DetectedSleepSession;
  profile: HunterProfile;
  ibadahToday: IbadahRecord;
  prayerTimes: Record<PrayerName, string>;
  dailyCoreToday: DailyCoreRecord;
  pinnedDungeon: DungeonProject | null;
  morningBootHours: number;
  ibadahEnabled?: boolean;
  onAcknowledge: (startRecommendedRaid?: number) => void;
  onAdjustTimes: (sleptTime24: string, wokeTime24: string) => void;
  onQuickHydrate: (deltaMl: number) => void;
  onDismiss: () => void;
}

export function SystemAwakeningModal({
  session,
  profile,
  ibadahToday,
  prayerTimes,
  dailyCoreToday,
  pinnedDungeon,
  morningBootHours,
  ibadahEnabled = true,
  onAcknowledge,
  onAdjustTimes,
  onQuickHydrate,
  onDismiss,
}: SystemAwakeningModalProps) {
  const [editingTimes, setEditingTimes] = useState(false);
  const [sleptDraft, setSleptDraft] = useState(() => formatTime24hFromMs(session.sleptAtMs));
  const [wokeDraft, setWokeDraft] = useState(() => formatTime24hFromMs(session.wokeAtMs));

  const briefing = useMemo(
    () =>
      buildAwakeningBriefing({
        session,
        profile,
        ibadahToday,
        prayerTimes,
        dailyCoreToday,
        pinnedDungeon,
        morningBootHours,
      }),
    [session, profile, ibadahToday, prayerTimes, dailyCoreToday, pinnedDungeon, morningBootHours],
  );

  const qualityAccent =
    session.quality === 'PEAK'
      ? {
          border: 'border-[#10B981]/45',
          bg: 'bg-[#0C211B]',
          text: 'text-[#34D399]',
          panelClass: 'rpg-panel-cyan',
        }
      : session.quality === 'STEADY'
        ? {
            border: 'border-[#22D3EE]/45',
            bg: 'bg-[#0D212F]',
            text: 'text-[#67E8F9]',
            panelClass: 'rpg-panel-cyan',
          }
        : {
            border: 'border-[#EAB308]/45',
            bg: 'bg-[#221A0B]',
            text: 'text-[#FDE047]',
            panelClass: 'rpg-panel-gold',
          };

  const sourceLabel =
    session.source === 'AUTO_INACTIVITY'
      ? 'Auto-Detected'
      : session.source === 'ADJUSTED'
        ? 'Calibrated'
        : 'First-Day Baseline';

  const handleSaveAdjusted = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sleptDraft || !wokeDraft) return;
    onAdjustTimes(sleptDraft, wokeDraft);
    setEditingTimes(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070C]/85 p-4 backdrop-blur-md"
      role="presentation"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="system-awakening-title"
        className={`rpg-panel ${qualityAccent.panelClass} rpg-hero-frame relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#67E8F9]">
              <Sunrise className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
              <span>{briefing.headline}</span>
            </p>
            <h2
              id="system-awakening-title"
              className="font-display mt-1 text-2xl font-bold tracking-wide text-white"
            >
              Rise, {profile.hunterName}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9FB0C2]">
              The System woke up with you and calibrated today&apos;s pace to your recovery.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close Morning Briefing"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#9FB0C2] transition-colors hover:border-white/25 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Detected Sleep Window Telemetry */}
        <div className={`mt-5 rounded-xl border ${qualityAccent.border} ${qualityAccent.bg} p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <Moon className="h-4 w-4 text-[#67E8F9]" aria-hidden="true" />
              <span className="font-semibold text-white">{briefing.recoveryTitle}</span>
              <span className="text-white/25">·</span>
              <span className={`font-semibold ${qualityAccent.text}`}>{sourceLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSleptDraft(formatTime24hFromMs(session.sleptAtMs));
                setWokeDraft(formatTime24hFromMs(session.wokeAtMs));
                setEditingTimes((prev) => !prev);
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#9FB0C2] transition-colors hover:text-white"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              <span>{editingTimes ? 'Cancel' : 'Adjust Times'}</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-white/[0.07] bg-[#070C13]/75 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">Slept</p>
              <p className="tabular-num mt-0.5 text-sm font-bold text-white">
                {formatTime12hFromMs(session.sleptAtMs)}
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-[#070C13]/75 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">Woke Up</p>
              <p className="tabular-num mt-0.5 text-sm font-bold text-[#67E8F9]">
                {formatTime12hFromMs(session.wokeAtMs)}
              </p>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-[#070C13]/75 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">Rest Logged</p>
              <p className={`tabular-num mt-0.5 text-sm font-bold ${qualityAccent.text}`}>
                {session.durationHours}h{' '}
                <span className="text-[10px] font-normal text-[#677B8E]">
                  / {session.targetHours}h
                </span>
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
            {briefing.recoveryDirective}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[#9FB0C2]">
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
              <span>
                {session.curfewHonored
                  ? 'Night Curfew Honored (Auto-Verified)'
                  : 'Late Sleep Detected (Curfew Missed)'}
              </span>
            </span>
          </div>

          {/* Optional 2-Second Time Adjustment Form */}
          {editingTimes && (
            <form
              onSubmit={handleSaveAdjusted}
              className="mt-3.5 border-t border-white/10 pt-3.5"
            >
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#CBD5E1]">
                  <span>Actual Sleep Time</span>
                  <input
                    type="time"
                    value={sleptDraft}
                    onChange={(e) => setSleptDraft(e.target.value)}
                    className="tabular-num rounded-lg border border-white/15 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-medium text-[#CBD5E1]">
                  <span>Actual Wake Time</span>
                  <input
                    type="time"
                    value={wokeDraft}
                    onChange={(e) => setWokeDraft(e.target.value)}
                    className="tabular-num rounded-lg border border-white/15 bg-[#070C13] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
                  />
                </label>
              </div>
              <div className="mt-3 flex justify-end">
                <SystemButton type="submit" glowTone="cyan" variant="solid" className="min-h-[34px] px-3.5 py-1">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recalibrate Today</span>
                </SystemButton>
              </div>
            </form>
          )}
        </div>

        {/* Live Circadian Anchors Synced to Wake-Up */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#0A111A] px-3.5 py-2.5 text-xs">
            <Clock className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">
                Morning Boot Shield
              </p>
              <p className="tabular-num font-semibold text-white">
                Until {briefing.anchors.morningBootEndLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#0A111A] px-3.5 py-2.5 text-xs">
            <Coffee className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#677B8E]">
                90m Caffeine Unlock
              </p>
              <p className="tabular-num font-semibold text-[#FDE047]">
                After {briefing.anchors.caffeineUnlockLabel}
              </p>
            </div>
          </div>
        </div>

        <SystemDivider glowTone="cyan" className="my-4" />

        {/* Today's Opening Sequence */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#67E8F9]">
            Today&apos;s Opening Sequence
          </p>
          <ol className="mt-2.5 flex flex-col gap-2 text-xs">
            <li className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0A111A] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold text-white">1. Morning Hydration + Electrolytes</p>
                <p className="tabular-num text-[11px] text-[#9FB0C2]">
                  {dailyCoreToday.c2WaterMl} / {briefing.hydrationTargetMl} ml morning target
                </p>
              </div>
              {dailyCoreToday.c2WaterMl >= briefing.hydrationTargetMl ? (
                <span className="shrink-0 font-semibold text-[#34D399]">Secured</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onQuickHydrate(250)}
                  className="tabular-num inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#22D3EE]/40 bg-[#122637] px-2.5 py-1 text-[11px] font-semibold text-[#67E8F9] hover:border-[#22D3EE] hover:text-white"
                >
                  <Droplets className="h-3 w-3" aria-hidden="true" />
                  <span>+250ml</span>
                </button>
              )}
            </li>

            {ibadahEnabled && (
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0A111A] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-white">2. Layer 0 Spiritual Anchor</p>
                  <p className="text-[11px] text-[#9FB0C2]">Next Prayer: {briefing.nextPrayerLabel}</p>
                </div>
                <Moon className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
              </li>
            )}

            <li className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0A111A] px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold text-white">
                  {ibadahEnabled ? '3.' : '2.'} Opening Strike ({briefing.recommendedRaidMinutes}m Deep Raid)
                </p>
                <p className="truncate text-[11px] text-[#9FB0C2]">
                  {briefing.primaryFloorTitle
                    ? `${briefing.primaryGateTitle}: ${briefing.primaryFloorTitle}`
                    : 'Launch a focused Deep Raid to lock in early momentum'}
                </p>
              </div>
              <Swords className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            </li>
          </ol>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <SystemButton
            glowTone="cyan"
            variant="solid"
            onClick={() => onAcknowledge()}
            className="flex-1"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Arise — Begin Today</span>
          </SystemButton>
          {pinnedDungeon && (
            <SystemButton
              glowTone="gold"
              onClick={() => onAcknowledge(briefing.recommendedRaidMinutes)}
              className="sm:w-auto"
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start {briefing.recommendedRaidMinutes}m Raid</span>
            </SystemButton>
          )}
        </div>
      </div>
    </div>
  );
}
