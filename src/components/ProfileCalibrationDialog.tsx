import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  ActivityLevel,
  ClimateType,
  EmergencyContact,
  HunterProfile,
} from '../types/system';
import {
  ACTIVITY_LEVEL_LABELS,
  BLUEPRINT_DEFAULTS,
  CLIMATE_LABELS,
  computeBiologicalSchedule,
  computeHydrationPlan,
  createDefaultProfile,
  validateProfileDraft,
} from '../logic/profileEngine';
import { SystemButton, SystemDialog, SystemDivider } from './SystemComponents';

interface ProfileCalibrationDialogProps {
  profile: HunterProfile;
  isOnboarding: boolean;
  onDismiss: () => void;
  onSave: (nextProfile: HunterProfile) => void;
  onAcceptDefaults?: () => void;
}

export function ProfileCalibrationDialog({
  profile,
  isOnboarding,
  onDismiss,
  onSave,
  onAcceptDefaults,
}: ProfileCalibrationDialogProps) {
  const [hunterName, setHunterName] = useState(profile.hunterName);
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [climate, setClimate] = useState<ClimateType>(profile.climate);
  const [bedtime, setBedtime] = useState(profile.bedtime);
  const [sleepHours, setSleepHours] = useState(String(profile.sleepHours));
  const [startingStepBaseline, setStartingStepBaseline] = useState(
    String(profile.startingStepBaseline),
  );
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>(
    profile.emergencyContacts,
  );
  const [newContactName, setNewContactName] = useState('');
  const [newContactValue, setNewContactValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsedWeight = Number(weightKg);
  const parsedSleepHours = Number(sleepHours);

  const liveHydration = useMemo(
    () => computeHydrationPlan(parsedWeight),
    [parsedWeight],
  );

  const liveSchedule = useMemo(
    () => computeBiologicalSchedule(bedtime, parsedSleepHours, false),
    [bedtime, parsedSleepHours],
  );

  const handleResetDefaults = () => {
    const defaults = createDefaultProfile();
    setHunterName(defaults.hunterName);
    setWeightKg(String(defaults.weightKg));
    setActivityLevel(defaults.activityLevel);
    setClimate(defaults.climate);
    setBedtime(defaults.bedtime);
    setSleepHours(String(defaults.sleepHours));
    setStartingStepBaseline(String(defaults.startingStepBaseline));
    setError(null);
  };

  const handleAddContact = () => {
    const trimmedName = newContactName.trim();
    const trimmedContact = newContactValue.trim();
    if (!trimmedName || !trimmedContact) {
      setError('Enter both a name and phone/contact to add to the whitelist.');
      return;
    }
    const nextId =
      emergencyContacts.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    setEmergencyContacts((prev) => [
      ...prev,
      { id: nextId, name: trimmedName, contact: trimmedContact },
    ]);
    setNewContactName('');
    setNewContactValue('');
    setError(null);
  };

  const handleRemoveContact = (contactId: number) => {
    setEmergencyContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedSteps = Number(startingStepBaseline);

    const validationError = validateProfileDraft({
      hunterName,
      weightKg: parsedWeight,
      sleepHours: parsedSleepHours,
      startingStepBaseline: parsedSteps,
      bedtime,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    onSave({
      hunterName: hunterName.trim(),
      weightKg: Math.round(parsedWeight * 10) / 10,
      activityLevel,
      climate,
      bedtime: bedtime.trim(),
      sleepHours: Math.round(parsedSleepHours * 10) / 10,
      startingStepBaseline: Math.round(parsedSteps),
      emergencyContacts,
      onboardingCompleted: true,
    });
  };

  const inputClass =
    'w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3.5 py-2 text-sm text-white placeholder:text-[#64748B] focus:border-[#38BDF8] focus:outline-none';

  return (
    <SystemDialog
      title={isOnboarding ? 'System Awakening' : 'Biological Calibration'}
      subtitle={
        isOnboarding
          ? 'Calibrate your biological baseline to compute hydration, circadian windows, and step targets'
          : 'Adjust body weight, sleep schedule, step baseline, and emergency whitelist'
      }
      onDismiss={onDismiss}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-hunter-name" className="text-xs font-medium text-[#CBD5E1]">
            Hunter Name
          </label>
          <input
            id="profile-hunter-name"
            type="text"
            value={hunterName}
            onChange={(e) => {
              setHunterName(e.target.value);
              setError(null);
            }}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-weight-kg" className="text-xs font-medium text-[#CBD5E1]">
              Body Weight (kg)
            </label>
            <input
              id="profile-weight-kg"
              type="text"
              inputMode="decimal"
              value={weightKg}
              onChange={(e) => {
                setWeightKg(e.target.value);
                setError(null);
              }}
              className={`tabular-num ${inputClass}`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-step-baseline" className="text-xs font-medium text-[#CBD5E1]">
              Start Steps / Day
            </label>
            <input
              id="profile-step-baseline"
              type="text"
              inputMode="numeric"
              value={startingStepBaseline}
              onChange={(e) => {
                setStartingStepBaseline(e.target.value);
                setError(null);
              }}
              className={`tabular-num ${inputClass}`}
            />
          </div>
        </div>

        <p className="-mt-2 text-[11px] text-[#64748B]">
          Steps scale +{BLUEPRINT_DEFAULTS.STEP_LEVEL_UP_INCREMENT} after{' '}
          {BLUEPRINT_DEFAULTS.STEP_STREAK_DAYS_FOR_LEVEL_UP} consecutive completions up to{' '}
          {BLUEPRINT_DEFAULTS.OPTIMAL_STEP_BASELINE.toLocaleString()} ceiling.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-activity-level" className="text-xs font-medium text-[#CBD5E1]">
              Activity Level
            </label>
            <select
              id="profile-activity-level"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
            >
              {(Object.keys(ACTIVITY_LEVEL_LABELS) as ActivityLevel[]).map((key) => (
                <option key={key} value={key} className="bg-[#0C121D] text-white">
                  {ACTIVITY_LEVEL_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-climate" className="text-xs font-medium text-[#CBD5E1]">
              Climate
            </label>
            <select
              id="profile-climate"
              value={climate}
              onChange={(e) => setClimate(e.target.value as ClimateType)}
              className="w-full rounded-xl border border-white/[0.1] bg-[#06090F] px-3 py-2 text-xs text-white focus:border-[#38BDF8] focus:outline-none"
            >
              {(Object.keys(CLIMATE_LABELS) as ClimateType[]).map((key) => (
                <option key={key} value={key} className="bg-[#0C121D] text-white">
                  {CLIMATE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-bedtime" className="text-xs font-medium text-[#CBD5E1]">
              Target Bedtime
            </label>
            <input
              id="profile-bedtime"
              type="time"
              value={bedtime}
              onChange={(e) => {
                setBedtime(e.target.value);
                setError(null);
              }}
              className={`tabular-num ${inputClass}`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-sleep-hours" className="text-xs font-medium text-[#CBD5E1]">
              Sleep Target (hrs)
            </label>
            <input
              id="profile-sleep-hours"
              type="text"
              inputMode="decimal"
              value={sleepHours}
              onChange={(e) => {
                setSleepHours(e.target.value);
                setError(null);
              }}
              className={`tabular-num ${inputClass}`}
            />
          </div>
        </div>

        {/* Live Computed Targets Preview */}
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
          <p className="text-xs font-semibold text-[#38BDF8]">Computed Biological Schedule</p>
          <SystemDivider glowTone="gray" className="my-2.5" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Daily Water</span>
              <span className="tabular-num font-semibold text-[#34D399]">
                {liveHydration.dailyTotalMl} ml
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Morning 20%</span>
              <span className="tabular-num font-semibold text-[#34D399]">
                {liveHydration.morningTargetMl} ml
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Wake-Up</span>
              <span className="tabular-num font-semibold text-white">{liveSchedule.wakeUp}</span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Caffeine (+90m)</span>
              <span className="tabular-num font-semibold text-white">
                {liveSchedule.caffeineUnlock}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Boot ({liveSchedule.morningBootHours}h)</span>
              <span className="tabular-num font-semibold text-white">
                {liveSchedule.morningBootEnd}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Warm Light</span>
              <span className="tabular-num font-semibold text-[#F59E0B]">
                {liveSchedule.warmLightStart}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">Curfew (-45m)</span>
              <span className="tabular-num font-semibold text-[#F59E0B]">
                {liveSchedule.shutdownCurfew}
              </span>
            </div>
            <div className="flex justify-between gap-1">
              <span className="text-[#94A3B8]">PC Lockout</span>
              <span className="tabular-num font-semibold text-[#F43F5E]">
                {liveSchedule.pcLockout}
              </span>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-[#64748B]">
            Formula: Weight × {BLUEPRINT_DEFAULTS.HYDRATION_ML_PER_KG} ml · Morning target includes
            a pinch of mineral salt.
          </p>
        </div>

        {/* Emergency Contacts Whitelist */}
        <div className="flex flex-col gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
          <div>
            <p className="text-xs font-semibold text-[#F59E0B]">Emergency Whitelist</p>
            <p className="text-[11px] text-[#64748B]">
              Always reachable during Morning Boot &amp; Penalty lockouts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input
              id="profile-contact-name"
              aria-label="Emergency contact name"
              type="text"
              placeholder="Name (e.g. Mom)"
              value={newContactName}
              onChange={(e) => {
                setNewContactName(e.target.value);
                setError(null);
              }}
              className="rounded-xl border border-white/[0.1] bg-[#06090F] px-3 py-2 text-xs text-white placeholder:text-[#64748B] focus:border-[#F59E0B] focus:outline-none"
            />
            <input
              id="profile-contact-value"
              aria-label="Emergency contact number"
              type="text"
              placeholder="Phone / Note"
              value={newContactValue}
              onChange={(e) => {
                setNewContactValue(e.target.value);
                setError(null);
              }}
              className="rounded-xl border border-white/[0.1] bg-[#06090F] px-3 py-2 text-xs text-white placeholder:text-[#64748B] focus:border-[#F59E0B] focus:outline-none"
            />
            <SystemButton glowTone="gold" onClick={handleAddContact}>
              Add
            </SystemButton>
          </div>

          {emergencyContacts.length > 0 ? (
            <ul className="divide-y divide-white/[0.05] pt-1">
              {emergencyContacts.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                >
                  <span className="truncate text-[#E2E8F0]">
                    <strong className="text-white">{item.name}</strong> ·{' '}
                    <span className="tabular-num text-[#94A3B8]">{item.contact}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => handleRemoveContact(item.id)}
                    className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F43F5E]/12 hover:text-[#FDA4AF]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-[#64748B]">No emergency contacts added yet.</p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#FDA4AF]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="cursor-pointer text-xs font-medium text-[#7DD3FC] underline-offset-4 hover:underline"
          >
            Reset to Blueprint Defaults
          </button>

          <div className="flex flex-wrap gap-2">
            {isOnboarding ? (
              <>
                <SystemButton glowTone="gray" onClick={onAcceptDefaults ?? onDismiss}>
                  Use Blueprint Defaults
                </SystemButton>
                <SystemButton type="submit" glowTone="cyan" variant="solid">
                  Accept &amp; Awaken
                </SystemButton>
              </>
            ) : (
              <>
                <SystemButton glowTone="gray" onClick={onDismiss}>
                  Cancel
                </SystemButton>
                <SystemButton type="submit" glowTone="cyan" variant="solid">
                  Save Calibration
                </SystemButton>
              </>
            )}
          </div>
        </div>
      </form>
    </SystemDialog>
  );
}
