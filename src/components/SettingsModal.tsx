import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Shield,
  Smartphone,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import {
  AppTier,
  CorePillarId,
  ManagedApp,
  UserSettings,
} from '../types/system';
import { CORE_PILLAR_META } from '../logic/systemOsEngine';
import { PWAInstallButton } from './PWAInstallButton';
import { SystemButton, SystemDialog, SystemDivider } from './SystemComponents';

export type SettingsTab = 'GENERAL' | 'APPS' | 'RULES';

interface SettingsModalProps {
  hunterName: string;
  settings: UserSettings;
  managedApps: ManagedApp[];
  autoDetectSleepEnabled: boolean;
  initialSection?: SettingsTab;
  onUpdateSettings: (next: UserSettings) => void;
  onToggleAutoDetectSleep: (enabled: boolean) => void;
  onOpenCalibrate: () => void;
  onUpdateAppTier: (appId: string, nextTier: AppTier) => void;
  onAddManagedApp: (name: string, category: string, tier: AppTier, passCost?: number, passMin?: number) => void;
  onDeleteManagedApp: (appId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => string | null;
  onResetToZero: () => void;
  onDismiss: () => void;
}

export function SettingsModal({
  hunterName,
  settings,
  managedApps,
  autoDetectSleepEnabled,
  initialSection = 'GENERAL',
  onUpdateSettings,
  onToggleAutoDetectSleep,
  onOpenCalibrate,
  onUpdateAppTier,
  onAddManagedApp,
  onDeleteManagedApp,
  onExportBackup,
  onImportBackup,
  onResetToZero,
  onDismiss,
}: SettingsModalProps) {
  const [section, setSection] = useState<SettingsTab>(initialSection);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [pendingDowngrade, setPendingDowngrade] = useState<{ app: ManagedApp; targetTier: AppTier } | null>(null);

  // Add App form
  const [newAppName, setNewAppName] = useState('');
  const [newAppCategory, setNewAppCategory] = useState('Utility');
  const [newAppTier, setNewAppTier] = useState<AppTier>('INTENTIONAL');
  const [newAppCost, setNewAppCost] = useState('40');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleToggleCorePillar = (id: CorePillarId) => {
    const exists = settings.mandatoryCoreIds.includes(id);
    if (exists && settings.mandatoryCoreIds.length <= 1) {
      setErrorMsg('At least 1 Core Daily Quest must remain active.');
      return;
    }
    setErrorMsg(null);
    const nextIds = exists
      ? settings.mandatoryCoreIds.filter((x) => x !== id)
      : [...settings.mandatoryCoreIds, id];
    onUpdateSettings({ ...settings, mandatoryCoreIds: nextIds });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const err = onImportBackup(content);
      if (err) {
        setErrorMsg(err);
        setStatusMsg(null);
      } else {
        setErrorMsg(null);
        setStatusMsg('Hunter backup restored successfully.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleTierSelect = (app: ManagedApp, nextTier: AppTier) => {
    if (app.tier === nextTier) return;
    if (app.tier === 'VAULT' && nextTier !== 'VAULT') {
      // Friction confirmation before weakening a Tier 3 Dopamine Vault lock
      setPendingDowngrade({ app, targetTier: nextTier });
      return;
    }
    onUpdateAppTier(app.id, nextTier);
  };

  const handleAddAppSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newAppName.trim();
    if (!trimmed) return;
    onAddManagedApp(
      trimmed,
      newAppCategory.trim() || 'App',
      newAppTier,
      newAppTier === 'VAULT' ? Math.max(10, parseInt(newAppCost, 10) || 40) : undefined,
      newAppTier === 'VAULT' ? 30 : undefined,
    );
    setNewAppName('');
    setStatusMsg(`Added "${trimmed}" to ${newAppTier === 'ESSENTIAL' ? 'Tier 1' : newAppTier === 'INTENTIONAL' ? 'Tier 2' : 'Tier 3 Vault'}.`);
  };

  return (
    <SystemDialog
      title="Settings"
      subtitle={`System OS configuration for ${hunterName}`}
      onDismiss={onDismiss}
    >
      <div className="flex flex-col gap-4">
        {/* Clean 3-tab selector inside Settings */}
        <div
          className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090F17] p-1"
          role="tablist"
          aria-label="Settings categories"
        >
          {(
            [
              { id: 'GENERAL', label: 'System' },
              { id: 'APPS', label: 'App Tiers' },
              { id: 'RULES', label: 'Daily Core' },
            ] as { id: SettingsTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={section === t.id}
              onClick={() => {
                setSection(t.id);
                setErrorMsg(null);
              }}
              className={`cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                section === t.id
                  ? 'bg-[#18293A] text-[#67E8F9]'
                  : 'text-[#9FB0C2] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <p className="rounded-lg border border-[#10B981]/35 bg-[#0D211B] px-3 py-2 text-xs text-[#6EE7B7]">
            {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p role="alert" className="rounded-lg border border-[#EF4444]/35 bg-[#241015] px-3 py-2 text-xs text-[#FCA5A5]">
            {errorMsg}
          </p>
        )}

        {section === 'GENERAL' && (
          <div className="flex flex-col gap-3">
            {/* System Audio Toggle */}
            <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0D1520] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Volume2 className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-white">System Audio</p>
                  <p className="text-[11px] text-[#677B8E]">RPG chimes on quest &amp; level-up</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.audioEnabled}
                aria-label="Toggle System Audio"
                onClick={() =>
                  onUpdateSettings({ ...settings, audioEnabled: !settings.audioEnabled })
                }
                className={`relative h-7 w-12 cursor-pointer rounded-full border transition-colors ${
                  settings.audioEnabled
                    ? 'border-[#22D3EE]/70 bg-[#153F4F]'
                    : 'border-white/15 bg-[#111923]'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full transition-transform ${
                    settings.audioEnabled
                      ? 'translate-x-6 bg-[#67E8F9]'
                      : 'translate-x-1 bg-[#677B8E]'
                  }`}
                />
              </button>
            </div>

            {/* Haptics Toggle */}
            <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0D1520] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Vibrate className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-white">Haptics</p>
                  <p className="text-[11px] text-[#677B8E]">Tactile vibration feedback on mobile</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.hapticsEnabled}
                aria-label="Toggle Haptics"
                onClick={() =>
                  onUpdateSettings({ ...settings, hapticsEnabled: !settings.hapticsEnabled })
                }
                className={`relative h-7 w-12 cursor-pointer rounded-full border transition-colors ${
                  settings.hapticsEnabled
                    ? 'border-[#22D3EE]/70 bg-[#153F4F]'
                    : 'border-white/15 bg-[#111923]'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full transition-transform ${
                    settings.hapticsEnabled
                      ? 'translate-x-6 bg-[#67E8F9]'
                      : 'translate-x-1 bg-[#677B8E]'
                  }`}
                />
              </button>
            </div>

            <SystemDivider glowTone="gray" className="my-1" />

            {/* Action Stack Matching Reference Settings Screen */}
            <PWAInstallButton variant="full" alwaysShowGuideFallback />
            <SystemButton
              glowTone="gray"
              onClick={() => {
                onDismiss();
                onOpenCalibrate();
              }}
              className="w-full justify-between"
            >
              <span>Change Name &amp; Calibrate Profile</span>
              <Pencil className="h-3.5 w-3.5 text-[#67E8F9]" aria-hidden="true" />
            </SystemButton>

            <SystemButton
              glowTone="gray"
              onClick={() => {
                onExportBackup();
                setStatusMsg('Hunter backup JSON downloaded.');
              }}
              className="w-full justify-between"
            >
              <span>Backup Data (Export JSON)</span>
              <Download className="h-3.5 w-3.5 text-[#67E8F9]" aria-hidden="true" />
            </SystemButton>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <SystemButton
              glowTone="gray"
              onClick={() => fileInputRef.current?.click()}
              className="w-full justify-between"
            >
              <span>Restore from Backup (Import JSON)</span>
              <Upload className="h-3.5 w-3.5 text-[#67E8F9]" aria-hidden="true" />
            </SystemButton>

            <SystemButton
              glowTone="gray"
              onClick={() => setShowAbout((prev) => !prev)}
              className="w-full justify-between"
            >
              <span>About Hunter&apos;s System OS</span>
              <Info className="h-3.5 w-3.5 text-[#9FB0C2]" aria-hidden="true" />
            </SystemButton>

            {showAbout && (
              <div className="rounded-lg border border-white/[0.08] bg-[#0B121C] p-3.5 text-xs leading-relaxed text-[#9FB0C2]">
                Hunter&apos;s System combines a distraction-free 3-Tier Phone Launcher with real-life
                Daily Quests, Layer 0 Ibadah, multi-day Project Dungeons, and a Gold-gated Dopamine
                Exchange. All data is stored privately on your device with JSON backup support.
              </div>
            )}

            <SystemDivider glowTone="red" className="my-1" />

            {!confirmReset ? (
              <SystemButton
                glowTone="red"
                variant="solid"
                onClick={() => setConfirmReset(true)}
                className="w-full justify-between"
              >
                <span>Return to Zero</span>
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </SystemButton>
            ) : (
              <div className="rounded-lg border border-[#EF4444]/45 bg-[#200E12] p-3.5">
                <p className="text-xs font-semibold text-[#FCA5A5]">
                  Confirm Return to Zero? This wipes Level, Gold, Streaks, Dungeons, and History.
                </p>
                <div className="mt-3 flex gap-2">
                  <SystemButton glowTone="gray" onClick={() => setConfirmReset(false)} className="flex-1">
                    Cancel
                  </SystemButton>
                  <SystemButton
                    glowTone="red"
                    variant="solid"
                    onClick={() => {
                      onResetToZero();
                      setConfirmReset(false);
                      onDismiss();
                    }}
                    className="flex-1"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Wipe &amp; Reset</span>
                  </SystemButton>
                </div>
              </div>
            )}
          </div>
        )}

        {section === 'APPS' && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-[#9FB0C2]">
              Classify your apps across 3 tiers: <strong className="text-white">Tier 1 Essential</strong>{' '}
              (1-tap), <strong className="text-[#67E8F9]">Tier 2 Intentional</strong> (2-sec timebox),
              and <strong className="text-[#FDE047]">Tier 3 Vault</strong> (Gold-locked).
            </p>

            {pendingDowngrade && (
              <div className="rounded-lg border border-[#EAB308]/45 bg-[#221B0C] p-3.5 text-xs">
                <p className="font-semibold text-[#FDE047]">
                  Friction Check: Move &ldquo;{pendingDowngrade.app.name}&rdquo; out of Dopamine Vault?
                </p>
                <p className="mt-1 text-[#9FB0C2]">
                  Weakening a Vault lock reduces distraction protection. Only do this if it is genuinely
                  needed for work or utilities.
                </p>
                <div className="mt-3 flex gap-2">
                  <SystemButton glowTone="gray" onClick={() => setPendingDowngrade(null)} className="flex-1">
                    Keep Locked
                  </SystemButton>
                  <SystemButton
                    glowTone="gold"
                    variant="solid"
                    onClick={() => {
                      onUpdateAppTier(pendingDowngrade.app.id, pendingDowngrade.targetTier);
                      setPendingDowngrade(null);
                    }}
                    className="flex-1"
                  >
                    Confirm Change
                  </SystemButton>
                </div>
              </div>
            )}

            <form onSubmit={handleAddAppSubmit} className="grid grid-cols-1 gap-2 rounded-lg border border-white/[0.08] bg-[#0A111A] p-3 sm:grid-cols-2">
              <input
                type="text"
                aria-label="New app name"
                placeholder="App name (e.g., Telegram)"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#060B11] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
              <select
                aria-label="New app tier"
                value={newAppTier}
                onChange={(e) => setNewAppTier(e.target.value as AppTier)}
                className="rounded-lg border border-white/10 bg-[#060B11] px-3 py-2 text-xs text-white focus:border-[#22D3EE] focus:outline-none"
              >
                <option value="ESSENTIAL">Tier 1 · Essential</option>
                <option value="INTENTIONAL">Tier 2 · Intentional</option>
                <option value="VAULT">Tier 3 · Dopamine Vault</option>
              </select>
              <input
                type="text"
                aria-label="App category"
                placeholder="Category (e.g., Work)"
                value={newAppCategory}
                onChange={(e) => setNewAppCategory(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#060B11] px-3 py-2 text-xs text-white placeholder:text-[#677B8E] focus:border-[#22D3EE] focus:outline-none"
              />
              {newAppTier === 'VAULT' ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Vault pass gold cost"
                    value={newAppCost}
                    onChange={(e) => setNewAppCost(e.target.value.replace(/\D/g, ''))}
                    placeholder="Gold"
                    className="tabular-num w-20 rounded-lg border border-white/10 bg-[#060B11] px-2.5 py-2 text-xs text-white focus:border-[#EAB308] focus:outline-none"
                  />
                  <SystemButton type="submit" glowTone="cyan" variant="solid" className="flex-1">
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </SystemButton>
                </div>
              ) : (
                <SystemButton type="submit" glowTone="cyan" variant="solid">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add App</span>
                </SystemButton>
              )}
            </form>

            <ul className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0B121B] px-3">
              {managedApps.map((app) => (
                <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-3.5 w-3.5 text-[#677B8E]" aria-hidden="true" />
                    <span className="font-medium text-white">{app.name}</span>
                    <span className="text-[#677B8E]">· {app.category}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={`Tier for ${app.name}`}
                      value={app.tier}
                      onChange={(e) => handleTierSelect(app, e.target.value as AppTier)}
                      className="rounded-md border border-white/12 bg-[#070C13] px-2 py-1 text-[11px] text-[#E6EEF5] focus:border-[#22D3EE] focus:outline-none"
                    >
                      <option value="ESSENTIAL">Tier 1 Essential</option>
                      <option value="INTENTIONAL">Tier 2 Intentional</option>
                      <option value="VAULT">Tier 3 Vault</option>
                    </select>
                    <button
                      type="button"
                      aria-label={`Remove ${app.name}`}
                      onClick={() => onDeleteManagedApp(app.id)}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#677B8E] hover:bg-[#EF4444]/15 hover:text-[#FCA5A5]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {section === 'RULES' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#9FB0C2]">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <p>
                Only checked <strong className="text-white">Mandatory Core</strong> quests count
                toward your Daily Streak and trigger the Penalty Zone if missed. Unchecked protocols
                remain active as optional bonus XP/Gold buffs.
              </p>
            </div>

            <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0B121B] px-3.5">
              {CORE_PILLAR_META.map((pillar) => {
                const isMandatory = settings.mandatoryCoreIds.includes(pillar.id);
                return (
                  <label
                    key={pillar.id}
                    className="flex cursor-pointer items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{pillar.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#9FB0C2]">{pillar.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isMandatory}
                      onChange={() => handleToggleCorePillar(pillar.id)}
                      className="h-4 w-4 accent-[#22D3EE]"
                    />
                  </label>
                );
              })}
            </div>

            <div className="rounded-lg border border-[#22D3EE]/25 bg-[#0A1520] p-3.5">
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Automatic Sleep &amp; Wake Detection
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#9FB0C2]">
                    Detects overnight sleep and wake-up automatically from inactivity gaps and opens
                    your Morning Awakening Briefing with dynamic circadian anchors. On Native
                    Android (Phase 2), this connects directly to lockscreen &amp; Sleep API events.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoDetectSleepEnabled}
                  onChange={(e) => onToggleAutoDetectSleep(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#22D3EE]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </SystemDialog>
  );
}
