import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Droplets,
  Footprints,
  PhoneCall,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActivityLevel,
  ClimateType,
  EmergencyContact,
  HunterProfile,
} from '../types/system';
import {
  BLUEPRINT_DEFAULTS,
  computeAdjustedHydrationPlan,
  computeBiologicalSchedule,
  createDefaultProfile,
  validateProfileDraft,
} from '../logic/profileEngine';
import { SystemButton, SystemDivider } from './SystemComponents';
import shadowCrestImg from '../assets/images/shadow_monarch_crest_1795812024269.jpg';
import runicBackdropImg from '../assets/images/runic_metal_backdrop_1795812023010.jpg';

interface OnboardingAwakeningScreenProps {
  profile: HunterProfile;
  onSave: (nextProfile: HunterProfile) => void;
  onAcceptDefaults: () => void;
}

type OnboardingStep = 1 | 2 | 3;

const STEPS: { id: OnboardingStep; code: string; label: string; shortLabel: string }[] = [
  { id: 1, code: '01', label: 'Identity & Body', shortLabel: 'Identity' },
  { id: 2, code: '02', label: 'Circadian & Steps', shortLabel: 'Circadian' },
  { id: 3, code: '03', label: 'Shield & Awaken', shortLabel: 'Shield' },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; title: string; subtitle: string }[] = [
  { value: 'SEDENTARY', title: 'Sedentary', subtitle: 'Desk & freelance baseline' },
  { value: 'MODERATE', title: 'Moderate', subtitle: 'Daily calisthenics & walks' },
  { value: 'HIGH', title: 'High', subtitle: 'Heavy training & active output' },
];

const CLIMATE_OPTIONS: { value: ClimateType; title: string; subtitle: string }[] = [
  { value: 'TEMPERATE', title: 'Temperate', subtitle: 'Mild & balanced humidity' },
  { value: 'WARM', title: 'Warm', subtitle: 'Moderate heat exposure' },
  { value: 'HOT_HUMID', title: 'Hot & Humid', subtitle: 'Elevated hydration demand' },
];

const SLEEP_PRESETS = [5, 6, 7, 8];

export function OnboardingAwakeningScreen({
  profile,
  onSave,
  onAcceptDefaults,
}: OnboardingAwakeningScreenProps) {
  const [step, setStep] = useState<OnboardingStep>(1);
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
  const parsedSteps = Number(startingStepBaseline);

  const liveHydration = useMemo(
    () => computeAdjustedHydrationPlan(parsedWeight, activityLevel, climate),
    [parsedWeight, activityLevel, climate],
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
      setError('Enter both a name and phone/contact to add to the emergency whitelist.');
      return;
    }
    const nextId = emergencyContacts.reduce((max, item) => Math.max(max, item.id), 0) + 1;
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

  const validateStep = (targetStep: OnboardingStep): boolean => {
    if (targetStep === 1) {
      if (!hunterName.trim()) {
        setError('Hunter name is required.');
        return false;
      }
      if (!Number.isFinite(parsedWeight) || parsedWeight < 30 || parsedWeight > 250) {
        setError('Body weight must be between 30 and 250 kg.');
        return false;
      }
    }
    if (targetStep === 2) {
      if (!/^\d{2}:\d{2}$/.test(bedtime.trim())) {
        setError('Target bedtime must be a valid time (HH:MM).');
        return false;
      }
      if (!Number.isFinite(parsedSleepHours) || parsedSleepHours < 4 || parsedSleepHours > 12) {
        setError('Sleep target must be between 4 and 12 hours.');
        return false;
      }
      if (!Number.isFinite(parsedSteps) || parsedSteps < 1000 || parsedSteps > 20000) {
        setError('Starting daily steps must be between 1,000 and 20,000.');
        return false;
      }
    }
    setError(null);
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep(step)) return;
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
  };

  const handleJumpStep = (target: OnboardingStep) => {
    if (target < step) {
      setError(null);
      setStep(target);
      return;
    }
    if (target === 2 && validateStep(1)) {
      setStep(2);
    } else if (target === 3 && validateStep(1) && validateStep(2)) {
      setStep(3);
    }
  };

  const handleAwaken = (event: React.FormEvent) => {
    event.preventDefault();
    if (step < 3) {
      handleNextStep();
      return;
    }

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

  const stepMeta: Record<OnboardingStep, { eyebrow: string; title: string; subtitle: string }> = {
    1: {
      eyebrow: 'System Notification · Player Qualification',
      title: 'You have qualified to be a Player.',
      subtitle:
        'Calibrate your biological identity to initialize hydration targets and personal rank benchmarks.',
    },
    2: {
      eyebrow: 'Circadian Architecture · Rhythm Lock',
      title: 'Set your biological rhythm.',
      subtitle:
        'Anchor your bedtime, sleep duration, and progressive step baseline. All protocol windows compute automatically.',
    },
    3: {
      eyebrow: 'Final Protocol · Shield & Awakening',
      title: 'Configure your emergency shield.',
      subtitle:
        'Whitelist critical contacts who can reach you during Morning Boot and Penalty lockouts, then enter the System.',
    },
  };

  const inputClass =
    'w-full rounded-xl border border-white/[0.1] bg-[#06090F]/90 px-4 py-3 text-sm text-white placeholder:text-[#64748B] transition-colors focus:border-[#38BDF8] focus:outline-none';

  return (
    <div className="rpg-canvas relative min-h-dvh overflow-x-hidden text-[#E6EEF5]">
      {/* Runic Metal Dark Fantasy Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src={runicBackdropImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-22"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#070B11]/86 via-[#070B11]/88 to-[#070B11]"
        />
      </div>

      {/* Main Centered Onboarding Container */}
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        {/* Top Minimalist Header */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#22D3EE]/35 bg-[#0C141E] shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
              <img
                src={shadowCrestImg}
                alt="Hunter's System Crest"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <p className="font-display text-sm font-bold tracking-wider text-white">
                HUNTER&apos;S SYSTEM
              </p>
              <p className="text-xs text-[#9FB0C2]">System OS Awakening</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAcceptDefaults}
            className="cursor-pointer whitespace-nowrap rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
          >
            Use Blueprint Defaults
          </button>
        </header>

        {/* Hero Awakening Headline + Clean 3-Step Progress Rail */}
        <div className="mt-7 max-w-2xl lg:mt-10">
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#38BDF8]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{stepMeta[step].eyebrow}</span>
          </p>
          <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {stepMeta[step].title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
            {stepMeta[step].subtitle}
          </p>
        </div>

        {/* 3-Step Horizontal Stepper */}
        <nav aria-label="Onboarding progress" className="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl">
          {STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isCompleted = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleJumpStep(item.id)}
                className="group flex cursor-pointer flex-col gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#38BDF8]"
              >
                <div
                  className={`h-[3px] w-full rounded-full transition-all duration-300 ${
                    isCurrent
                      ? 'bg-[#38BDF8]'
                      : isCompleted
                        ? 'bg-[#10B981]'
                        : 'bg-white/[0.1] group-hover:bg-white/[0.2]'
                  }`}
                />
                <div className="flex items-center gap-1.5 text-xs">
                  <span
                    className={`tabular-num font-semibold ${
                      isCurrent
                        ? 'text-[#38BDF8]'
                        : isCompleted
                          ? 'text-[#34D399]'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="inline h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      item.code
                    )}
                  </span>
                  <span
                    className={`truncate font-medium ${
                      isCurrent ? 'text-white' : isCompleted ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                    }`}
                  >
                    <span className="sm:hidden">{item.shortLabel}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Main 2-Column Split Grid */}
        <div className="mt-7 grid flex-1 grid-cols-1 items-start gap-6 pb-8 lg:grid-cols-12 lg:gap-8">
          {/* Left (7/12): Active Step Calibration Card */}
          <form
            onSubmit={handleAwaken}
            className="rpg-panel rpg-panel-cyan flex flex-col gap-6 rounded-xl p-5 backdrop-blur-xl sm:p-7 lg:col-span-7"
          >
            {step === 1 && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onboard-hunter-name" className="text-xs font-medium text-[#CBD5E1]">
                      Hunter Designation
                    </label>
                    <input
                      id="onboard-hunter-name"
                      type="text"
                      value={hunterName}
                      onChange={(e) => {
                        setHunterName(e.target.value);
                        setError(null);
                      }}
                      placeholder="e.g., Sung Jin-Woo"
                      className={inputClass}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="onboard-weight-kg" className="text-xs font-medium text-[#CBD5E1]">
                        Body Weight (kg)
                      </label>
                      <span className="tabular-num text-[11px] text-[#34D399]">
                        Adjusted: {liveHydration.dailyTotalMl} ml/day
                      </span>
                    </div>
                    <input
                      id="onboard-weight-kg"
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
                </div>

                {/* Activity Level Visual Selector */}
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="text-xs font-medium text-[#CBD5E1]">Activity Level</legend>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {ACTIVITY_OPTIONS.map((opt) => {
                      const active = activityLevel === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setActivityLevel(opt.value)}
                          aria-pressed={active}
                          className={`flex cursor-pointer flex-col rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#38BDF8]/55 bg-[#38BDF8]/10 text-white'
                              : 'border-white/[0.07] bg-white/[0.02] text-[#94A3B8] hover:border-white/[0.15] hover:text-white'
                          }`}
                        >
                          <span className="text-sm font-semibold">{opt.title}</span>
                          <span className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
                            {opt.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Climate Visual Selector */}
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="text-xs font-medium text-[#CBD5E1]">Local Climate</legend>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {CLIMATE_OPTIONS.map((opt) => {
                      const active = climate === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setClimate(opt.value)}
                          aria-pressed={active}
                          className={`flex cursor-pointer flex-col rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? 'border-[#38BDF8]/55 bg-[#38BDF8]/10 text-white'
                              : 'border-white/[0.07] bg-white/[0.02] text-[#94A3B8] hover:border-white/[0.15] hover:text-white'
                          }`}
                        >
                          <span className="text-sm font-semibold">{opt.title}</span>
                          <span className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
                            {opt.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onboard-bedtime" className="text-xs font-medium text-[#CBD5E1]">
                      Target Bedtime
                    </label>
                    <input
                      id="onboard-bedtime"
                      type="time"
                      value={bedtime}
                      onChange={(e) => {
                        setBedtime(e.target.value);
                        setError(null);
                      }}
                      className={`tabular-num ${inputClass}`}
                    />
                    <p className="text-[11px] text-[#64748B]">
                      Warm Light triggers -90m; Shutdown Curfew -45m.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onboard-sleep-hours" className="text-xs font-medium text-[#CBD5E1]">
                      Sleep Duration Target (hrs)
                    </label>
                    <input
                      id="onboard-sleep-hours"
                      type="text"
                      inputMode="decimal"
                      value={sleepHours}
                      onChange={(e) => {
                        setSleepHours(e.target.value);
                        setError(null);
                      }}
                      className={`tabular-num ${inputClass}`}
                    />
                    <div className="mt-1 flex items-center gap-1.5">
                      {SLEEP_PRESETS.map((hrs) => {
                        const selected = Number(sleepHours) === hrs;
                        return (
                          <button
                            key={hrs}
                            type="button"
                            onClick={() => {
                              setSleepHours(String(hrs));
                              setError(null);
                            }}
                            className={`tabular-num flex-1 cursor-pointer rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                              selected
                                ? 'border-[#38BDF8]/50 bg-[#38BDF8]/12 text-[#7DD3FC]'
                                : 'border-white/[0.08] bg-white/[0.02] text-[#94A3B8] hover:text-white'
                            }`}
                          >
                            {hrs}h
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <SystemDivider glowTone="gray" />

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="onboard-step-baseline"
                      className="flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]"
                    >
                      <Footprints className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                      <span>Starting Daily Step Baseline</span>
                    </label>
                    <span className="tabular-num text-xs text-[#94A3B8]">
                      Ceiling: {BLUEPRINT_DEFAULTS.OPTIMAL_STEP_BASELINE.toLocaleString()}
                    </span>
                  </div>
                  <input
                    id="onboard-step-baseline"
                    type="text"
                    inputMode="numeric"
                    value={startingStepBaseline}
                    onChange={(e) => {
                      setStartingStepBaseline(e.target.value);
                      setError(null);
                    }}
                    className={`tabular-num ${inputClass}`}
                  />
                  <p className="text-xs leading-relaxed text-[#94A3B8]">
                    Progressive overload automatically adds{' '}
                    <span className="tabular-num font-semibold text-white">
                      +{BLUEPRINT_DEFAULTS.STEP_LEVEL_UP_INCREMENT} steps
                    </span>{' '}
                    after every {BLUEPRINT_DEFAULTS.STEP_STREAK_DAYS_FOR_LEVEL_UP} consecutive
                    completions up to the{' '}
                    <span className="tabular-num font-semibold text-white">
                      {BLUEPRINT_DEFAULTS.OPTIMAL_STEP_BASELINE.toLocaleString()}
                    </span>{' '}
                    optimal baseline.
                  </p>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-5">
                <div className="flex items-start gap-3">
                  <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-base font-semibold text-white">
                      Emergency Whitelist (Optional)
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#94A3B8]">
                      Add family or urgent contacts who remain reachable even when Morning Boot Mode
                      or Penalty Lockouts shield distractions.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    id="onboard-contact-name"
                    aria-label="Emergency contact name"
                    type="text"
                    placeholder="Name (e.g., Mom)"
                    value={newContactName}
                    onChange={(e) => {
                      setNewContactName(e.target.value);
                      setError(null);
                    }}
                    className={inputClass}
                  />
                  <input
                    id="onboard-contact-value"
                    aria-label="Emergency contact number"
                    type="text"
                    placeholder="Phone or Note"
                    value={newContactValue}
                    onChange={(e) => {
                      setNewContactValue(e.target.value);
                      setError(null);
                    }}
                    className={inputClass}
                  />
                  <SystemButton glowTone="gold" onClick={handleAddContact} className="sm:px-5">
                    Add
                  </SystemButton>
                </div>

                {emergencyContacts.length > 0 ? (
                  <ul className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.07] bg-white/[0.02] px-4">
                    {emergencyContacts.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <span className="truncate text-[#E2E8F0]">
                          <strong className="text-white">{item.name}</strong> ·{' '}
                          <span className="tabular-num text-[#94A3B8]">{item.contact}</span>
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => handleRemoveContact(item.id)}
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F43F5E]/12 hover:text-[#FDA4AF]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="rounded-xl border border-dashed border-white/[0.1] px-4 py-5 text-center text-xs text-[#64748B]">
                    No emergency contacts added yet — you can skip and add them later in Calibrate.
                  </div>
                )}

                <div className="flex items-start gap-2.5 border-t border-white/[0.06] pt-4 text-xs text-[#94A3B8]">
                  <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                  <span>
                    Layer 0 Ibadah defaults to <strong className="text-white">Rangpur, Bangladesh (Karachi 18°)</strong>{' '}
                    and can be changed anytime in Quests → Location.
                  </span>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-[#FDA4AF]">
                {error}
              </p>
            )}

            {/* Form Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#94A3B8] transition-colors hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>

              <div className="flex items-center gap-2.5">
                {step > 1 && (
                  <SystemButton
                    glowTone="gray"
                    onClick={() => {
                      setError(null);
                      setStep((prev) => (prev === 3 ? 2 : 1));
                    }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back</span>
                  </SystemButton>
                )}

                {step < 3 ? (
                  <SystemButton
                    key="onboard-continue"
                    type="button"
                    glowTone="cyan"
                    variant="solid"
                    onClick={handleNextStep}
                    className="px-5"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </SystemButton>
                ) : (
                  <SystemButton
                    key="onboard-awaken"
                    type="submit"
                    glowTone="cyan"
                    variant="solid"
                    className="px-6"
                  >
                    <span>Accept &amp; Awaken</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </SystemButton>
                )}
              </div>
            </div>
          </form>

          {/* Right (5/12): Live Biological Blueprint Preview */}
          <aside className="rpg-panel rounded-xl p-5 backdrop-blur-xl sm:p-6 lg:sticky lg:top-8 lg:col-span-5">
            {/* Live Hunter Identity Strip */}
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#22D3EE]/35 bg-[#0C141E]">
                <img
                  src={shadowCrestImg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="tabular-num text-[11px] font-semibold text-[#67E8F9]">
                  E-Rank · Level 1
                </p>
                <p className="font-display truncate text-lg font-bold text-white">
                  {hunterName.trim() || 'HUNTER (YOU)'}
                </p>
              </div>
            </div>

            <SystemDivider glowTone="gray" className="my-4" />

            {/* Live Adjusted Hydration Summary */}
            <div className="grid grid-cols-2 gap-4 pb-4">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#9FB0C2]">
                  <Droplets className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  <span>Adjusted Hydration</span>
                </div>
                <p className="tabular-num font-display mt-1 text-2xl font-bold text-[#34D399]">
                  {liveHydration.dailyTotalMl} ml
                </p>
                <p className="tabular-num mt-0.5 text-[11px] text-[#677B8E]">
                  {liveHydration.baseMl} base + {liveHydration.activityBonusMl} act +{' '}
                  {liveHydration.climateBonusMl} clim
                </p>
              </div>

              <div className="border-l border-white/[0.08] pl-4">
                <p className="text-[11px] text-[#9FB0C2]">Morning Target (20%)</p>
                <p className="tabular-num font-display mt-1 text-2xl font-bold text-[#34D399]">
                  {liveHydration.morningTargetMl} ml
                </p>
                <p className="mt-0.5 text-[11px] text-[#677B8E]">+ pinch of mineral salt</p>
              </div>
            </div>

            {/* Live Computed 6-Point Circadian Schedule */}
            <div className="border-t border-white/[0.06] pt-3">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Live Circadian Schedule</span>
                <Clock className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              </div>

              <div className="divide-y divide-white/[0.06] text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#94A3B8]">Wake-Up</span>
                  <span className="tabular-num font-semibold text-white">{liveSchedule.wakeUp}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#94A3B8]">Caffeine Unlock (+90m)</span>
                  <span className="tabular-num font-semibold text-white">
                    {liveSchedule.caffeineUnlock}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#94A3B8]">
                    Morning Boot ({liveSchedule.morningBootHours}h)
                  </span>
                  <span className="tabular-num font-semibold text-[#38BDF8]">
                    {liveSchedule.wakeUp} – {liveSchedule.morningBootEnd}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#94A3B8]">Warm Light (-90m)</span>
                  <span className="tabular-num font-semibold text-[#F59E0B]">
                    {liveSchedule.warmLightStart}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#94A3B8]">Shutdown Curfew (-45m)</span>
                  <span className="tabular-num font-semibold text-[#F59E0B]">
                    {liveSchedule.shutdownCurfew}{' '}
                    <span className="text-[11px] text-[#F43F5E]">(PC {liveSchedule.pcLockout})</span>
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#94A3B8]">Sleep Window</span>
                  <span className="tabular-num font-semibold text-white">
                    {liveSchedule.bedtime} ({Number.isFinite(parsedSleepHours) ? parsedSleepHours : 5}h)
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-[#94A3B8]">
              <span>
                Steps:{' '}
                <strong className="tabular-num text-white">
                  {(Number.isFinite(parsedSteps) && parsedSteps > 0
                    ? Math.round(parsedSteps)
                    : BLUEPRINT_DEFAULTS.STARTING_STEP_BASELINE
                  ).toLocaleString()}
                </strong>{' '}
                → {BLUEPRINT_DEFAULTS.OPTIMAL_STEP_BASELINE.toLocaleString()}
              </span>
              <span>
                Whitelist:{' '}
                <strong className="tabular-num text-[#F59E0B]">{emergencyContacts.length}</strong>
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
