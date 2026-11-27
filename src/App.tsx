import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Compass,
  Settings,
  Shield,
  ShoppingCart,
  SunMoon,
  Swords,
} from 'lucide-react';
import {
  ActiveAppSession,
  ActiveTab,
  AppTier,
  BiomarkerAssessment,
  DungeonProject,
  HunterProfile,
  HunterTierRank,
  ManagedApp,
  PersistedSystemState,
  PrayerLocationSettings,
  PrayerName,
  QuestDifficulty,
  RpgShopItemId,
  SkyCondition,
  StatType,
  SurvivalOption,
  SystemNotification,
  UserSettings,
} from './types/system';
import {
  completeCheckboxQuest,
  completeQadaDebt,
  createDefaultIbadah,
  finalizeIbadahDay,
  getHunterRank,
  getLocalDateString,
  incrementCounterQuest,
  purchaseRewardAction,
  togglePrayerInRecord,
} from './logic/systemEngine';
import {
  completeCaffeineBufferQuest,
  completeCalisthenicsQuest,
  completeDeepRaidQuest,
  completeMorningBootQuest,
  completeShutdownCurfewQuest,
  completeSleepWindowQuest,
  completeSunlightQuest,
  completeWarmLightQuest,
  createDefaultDailyCoreRecord,
  logEarlyCaffeineAction,
  logHydrationAction,
  logStepsAction,
  recordRaidBailout,
} from './logic/dailyCoreEngine';
import {
  appendHistoryEvent,
  completeSurvivalQuest,
  deployVitStreakShield,
  updateSurvivalSquats,
} from './logic/penaltyEngine';
import {
  computeActiveStatPerks,
  mergeBlueprintPresets,
} from './logic/rankAndPerksEngine';
import {
  computeUnlockedTitles,
  countMandatoryCoreProgress,
  createDungeonProject,
  deployIronWillCharge,
  finalizeDailyCoreWithPolicy,
  purchaseRpgShopItem,
  toggleDungeonFloorAction,
} from './logic/systemOsEngine';
import { playSystemChime, triggerHaptic } from './logic/soundEngine';
import { getFormattedPrayerTimes } from './logic/prayerTimeCalculator';
import {
  exportStateToBackupJson,
  hydrateAndRolloverState,
  importStateFromBackupJson,
  loadPersistedStateWithNotifications,
  resetToZeroState,
  savePersistedState,
} from './logic/storage';
import { DeepRaidOverlay } from './components/DeepRaidOverlay';
import { NotificationOverlays } from './components/NotificationOverlays';
import { OnboardingAwakeningScreen } from './components/OnboardingAwakeningScreen';
import { ProfileCalibrationDialog } from './components/ProfileCalibrationDialog';
import { SettingsModal } from './components/SettingsModal';
import { OsHomeScreen } from './screens/OsHomeScreen';
import { StatusScreen } from './screens/StatusScreen';
import { QuestScreen } from './screens/QuestScreen';
import { DungeonsScreen } from './screens/DungeonsScreen';
import { ShopScreen } from './screens/ShopScreen';
import shadowCrestImg from './assets/images/shadow_monarch_crest_1795812024269.jpg';
import runicBackdropImg from './assets/images/runic_metal_backdrop_1795812023010.jpg';

const NAV_ITEMS: {
  tab: ActiveTab;
  label: string;
  description: string;
  icon: typeof Shield;
}[] = [
  {
    tab: ActiveTab.OS,
    label: 'OS',
    description: 'Launcher, clock & app firewall',
    icon: Compass,
  },
  {
    tab: ActiveTab.STATUS,
    label: 'Status',
    description: 'Hunter rank, buffs & stats',
    icon: Shield,
  },
  {
    tab: ActiveTab.QUESTS,
    label: 'Quests',
    description: 'Ibadah, daily core & habits',
    icon: CheckSquare,
  },
  {
    tab: ActiveTab.DUNGEONS,
    label: 'Dungeons',
    description: 'Multi-day projects & raids',
    icon: Swords,
  },
  {
    tab: ActiveTab.SHOP,
    label: 'Shop',
    description: 'Vault passes, buffs & titles',
    icon: ShoppingCart,
  },
];

export function App() {
  const initialLoad = useMemo(() => loadPersistedStateWithNotifications(), []);
  const [persisted, setPersisted] = useState<PersistedSystemState>(initialLoad.state);
  const [activeTab, setActiveTab] = useState<ActiveTab>(ActiveTab.OS);
  const [todayStr, setTodayStr] = useState<string>(() => getLocalDateString());
  const [notification, setNotification] = useState<SystemNotification | null>(
    initialLoad.startupNotification,
  );
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return false;
      }
    }
    return !initialLoad.state.profile.onboardingCompleted;
  });
  const [showProfileDialog, setShowProfileDialog] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  const prayerTimes = useMemo(
    () => getFormattedPrayerTimes(new Date(), persisted.prayerSettings),
    [todayStr, persisted.prayerSettings],
  );

  // Persist every state change to localStorage
  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  // Live Midnight Rollover + Expired App Session Cleanup (runs every 30s)
  useEffect(() => {
    const id = window.setInterval(() => {
      const currentDay = getLocalDateString();
      const nowMs = Date.now();
      if (currentDay !== todayStr) {
        setTodayStr(currentDay);
        setPersisted((prev) => {
          const rolled = hydrateAndRolloverState(prev, new Date(nowMs));
          if (rolled.startupNotification) {
            setNotification(rolled.startupNotification);
          }
          return rolled.state;
        });
      } else {
        setPersisted((prev) => {
          const hasExpired = prev.activeAppSessions.some((s) => s.expiresAt <= nowMs);
          if (!hasExpired) return prev;
          return {
            ...prev,
            activeAppSessions: prev.activeAppSessions.filter((s) => s.expiresAt > nowMs),
          };
        });
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, [todayStr]);

  // Auto-recompute unlocked Hunter Titles whenever key milestones progress
  const totalFocusMinutes = useMemo(
    () =>
      Object.values(persisted.dailyCoreByDate).reduce(
        (sum, rec) => sum + (rec.f1FocusedMinutes || 0),
        0,
      ),
    [persisted.dailyCoreByDate],
  );

  useEffect(() => {
    const nextTitles = computeUnlockedTitles(
      persisted.stats,
      persisted.streak,
      persisted.dungeons,
      totalFocusMinutes,
      persisted.unlockedTitles,
    );
    if (nextTitles.length !== persisted.unlockedTitles.length) {
      setPersisted((prev) => ({
        ...prev,
        unlockedTitles: nextTitles,
      }));
    }
  }, [persisted.stats, persisted.streak, persisted.dungeons, totalFocusMinutes, persisted.unlockedTitles]);

  const emitFeedback = useCallback(
    (sound: 'QUEST' | 'LEVEL_UP' | 'GOLD' | 'LOCK' | 'DUNGEON' | 'CLICK', hapticMs: number = 18) => {
      playSystemChime(sound, persisted.settings.audioEnabled);
      triggerHaptic(hapticMs, persisted.settings.hapticsEnabled);
    },
    [persisted.settings.audioEnabled, persisted.settings.hapticsEnabled],
  );

  const pushNotification = useCallback(
    (notif: SystemNotification | null) => {
      if (!notif) return;
      setNotification(notif);
      if (notif.type === 'LEVEL_UP') emitFeedback('LEVEL_UP', 40);
      else if (notif.type === 'DUNGEON_CLEARED') emitFeedback('DUNGEON', 40);
      else if (notif.type === 'REWARD_PURCHASED' || notif.type === 'ITEM_ACQUIRED')
        emitFeedback('GOLD', 25);
      else if (notif.type === 'PENALTY_ZONE_ACTIVATED' || notif.type === 'IBADAH_DEBT_ALERT')
        emitFeedback('LOCK', 35);
      else emitFeedback('QUEST', 20);
    },
    [emitFeedback],
  );

  const ibadahToday = persisted.ibadahByDate[todayStr] ?? createDefaultIbadah(todayStr);
  const dailyCoreToday =
    persisted.dailyCoreByDate[todayStr] ??
    createDefaultDailyCoreRecord(
      todayStr,
      persisted.calisthenicsNextDay,
      persisted.stepProgression.currentTargetSteps,
    );

  const perks = useMemo(
    () => computeActiveStatPerks(persisted.stats, persisted.vitShieldsUsed),
    [persisted.stats, persisted.vitShieldsUsed],
  );

  const hunterRank = getHunterRank(persisted.stats.level);
  const coreProgress = useMemo(
    () =>
      countMandatoryCoreProgress(
        dailyCoreToday,
        persisted.profile,
        persisted.settings.mandatoryCoreIds,
      ),
    [dailyCoreToday, persisted.profile, persisted.settings.mandatoryCoreIds],
  );
  const inGoldDebt = persisted.stats.gold < 0;
  const shadowCloakActive = Boolean(
    persisted.rpgBuffs.shadowCloakUntil && persisted.rpgBuffs.shadowCloakUntil > Date.now(),
  );
  const effectiveStoreDiscount = Math.min(
    40,
    perks.senGoldTaxDiscountPercent + (shadowCloakActive ? 10 : 0),
  );

  // --- Layer 0 Ibadah Handlers ---
  const handleTogglePrayer = (prayerName: PrayerName) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => {
      const currentRecord = prev.ibadahByDate[todayStr] ?? createDefaultIbadah(todayStr);
      return {
        ...prev,
        ibadahByDate: {
          ...prev.ibadahByDate,
          [todayStr]: togglePrayerInRecord(currentRecord, prayerName),
        },
      };
    });
  };

  const handleFinalizeIbadahDay = () => {
    const result = finalizeIbadahDay(persisted.stats, persisted.ibadahByDate, todayStr);
    const nowMs = Date.now();
    setPersisted((prev) => {
      let nextHistory = prev.historyLog;
      if (result.notification?.type === 'IBADAH_DEBT_ALERT') {
        nextHistory = appendHistoryEvent(nextHistory, {
          timestamp: nowMs,
          date: todayStr,
          category: 'IBADAH',
          severity: 'CRITICAL',
          message: `[SYSTEM WARNING: ${result.notification.missedCount} missed prayer(s) logged. Total Qada Debt: ${result.notification.totalDebt}. Gold Frozen.]`,
        });
      } else if (result.notification?.type === 'IBADAH_DAY_CLEARED') {
        nextHistory = appendHistoryEvent(nextHistory, {
          timestamp: nowMs,
          date: todayStr,
          category: 'IBADAH',
          severity: 'SUCCESS',
          message: `[SYSTEM REPORT: All 5 daily prayers secured for ${todayStr}.]`,
        });
      }
      return {
        ...prev,
        stats: result.stats,
        ibadahByDate: result.ibadahByDate,
        historyLog: nextHistory,
      };
    });
    pushNotification(result.notification);
  };

  const handleUpdatePrayerSettings = (nextSettings: PrayerLocationSettings) => {
    setPersisted((prev) => ({
      ...prev,
      prayerSettings: nextSettings,
    }));
  };

  const handleCompleteQada = () => {
    emitFeedback('QUEST', 18);
    setPersisted((prev) => ({
      ...prev,
      stats: completeQadaDebt(prev.stats),
    }));
  };

  // --- Profile & Settings Handlers ---
  const handleSaveProfile = (nextProfile: HunterProfile) => {
    emitFeedback('QUEST', 20);
    setPersisted((prev) => {
      const stepTargetChanged =
        prev.profile.startingStepBaseline !== nextProfile.startingStepBaseline &&
        prev.stepProgression.totalLevelUps === 0;
      const nextStepProgression = stepTargetChanged
        ? {
            ...prev.stepProgression,
            currentTargetSteps: nextProfile.startingStepBaseline,
          }
        : prev.stepProgression;
      const currentCore =
        prev.dailyCoreByDate[todayStr] ??
        createDefaultDailyCoreRecord(
          todayStr,
          prev.calisthenicsNextDay,
          nextStepProgression.currentTargetSteps,
        );
      return {
        ...prev,
        profile: {
          ...nextProfile,
          onboardingCompleted: true,
        },
        stepProgression: nextStepProgression,
        dailyCoreByDate: {
          ...prev.dailyCoreByDate,
          [todayStr]: stepTargetChanged
            ? { ...currentCore, p2TargetSteps: nextStepProgression.currentTargetSteps }
            : currentCore,
        },
      };
    });
    setShowOnboarding(false);
    setShowProfileDialog(false);
  };

  const handleAcceptProfileDefaults = () => {
    emitFeedback('QUEST', 18);
    setPersisted((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        onboardingCompleted: true,
      },
    }));
    setShowOnboarding(false);
    setShowProfileDialog(false);
  };

  const handleUpdateSettings = (next: UserSettings) => {
    setPersisted((prev) => ({ ...prev, settings: next }));
  };

  const handleUpdateAppTier = (appId: string, nextTier: AppTier) => {
    setPersisted((prev) => ({
      ...prev,
      managedApps: prev.managedApps.map((app) =>
        app.id === appId
          ? {
              ...app,
              tier: nextTier,
              passCostGold: nextTier === 'VAULT' ? app.passCostGold ?? 40 : undefined,
              passDurationMinutes: nextTier === 'VAULT' ? app.passDurationMinutes ?? 30 : undefined,
            }
          : app,
      ),
    }));
  };

  const handleAddManagedApp = (
    name: string,
    category: string,
    tier: AppTier,
    passCost?: number,
    passMin?: number,
  ) => {
    const id = `app-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setPersisted((prev) => ({
      ...prev,
      managedApps: [
        ...prev.managedApps,
        {
          id,
          name,
          category,
          tier,
          passCostGold: tier === 'VAULT' ? passCost ?? 40 : undefined,
          passDurationMinutes: tier === 'VAULT' ? passMin ?? 30 : undefined,
        },
      ],
    }));
  };

  const handleDeleteManagedApp = (appId: string) => {
    setPersisted((prev) => ({
      ...prev,
      managedApps: prev.managedApps.filter((a) => a.id !== appId),
    }));
  };

  const handleExportBackup = () => {
    const json = exportStateToBackupJson(persisted);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hunters-system-backup-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (rawJson: string): string | null => {
    const { state, error } = importStateFromBackupJson(rawJson);
    if (error || !state) return error ?? 'Restore failed.';
    setPersisted(state);
    emitFeedback('LEVEL_UP', 30);
    return null;
  };

  const handleResetToZero = () => {
    const fresh = resetToZeroState();
    setPersisted(fresh);
    setActiveTab(ActiveTab.OS);
    emitFeedback('LOCK', 35);
  };

  // --- System OS Launcher App Sessions ---
  const handleStartIntentionalSession = (
    app: ManagedApp,
    durationMinutes: number,
    purpose: string,
  ) => {
    const nowMs = Date.now();
    const session: ActiveAppSession = {
      id: `sess-${nowMs}`,
      appId: app.id,
      appName: app.name,
      kind: 'INTENTIONAL',
      purpose,
      startedAt: nowMs,
      expiresAt: nowMs + durationMinutes * 60 * 1000,
    };
    emitFeedback('CLICK', 14);
    setPersisted((prev) => ({
      ...prev,
      activeAppSessions: [...prev.activeAppSessions.filter((s) => s.appId !== app.id), session],
    }));
  };

  const handleEndAppSession = (sessionId: string) => {
    emitFeedback('CLICK', 10);
    setPersisted((prev) => ({
      ...prev,
      activeAppSessions: prev.activeAppSessions.filter((s) => s.id !== sessionId),
    }));
  };

  // --- Global Persistent Deep Raid Handlers (Survives Refresh & Tab Changes) ---
  const handleStartDeepRaid = (durationMinutes: number, dungeon: DungeonProject | null = null) => {
    emitFeedback('DUNGEON', 25);
    setPersisted((prev) => ({
      ...prev,
      activeTimers: {
        ...prev.activeTimers,
        deepRaid: {
          startedAt: Date.now(),
          durationMinutes,
          dungeonId: dungeon?.id ?? null,
          dungeonTitle: dungeon?.title ?? null,
        },
      },
    }));
  };

  const handleCompleteGlobalDeepRaid = useCallback(
    (focusedMinutes: number) => {
      const activeRaid = persisted.activeTimers.deepRaid;
      const goldRushMult = persisted.rpgBuffs.goldRushActive ? 2 : 1;
      const effectiveMult = perks.intFocusMultiplier * goldRushMult;
      const result = completeDeepRaidQuest(
        persisted.stats,
        dailyCoreToday,
        focusedMinutes,
        effectiveMult,
      );
      const nowMs = Date.now();
      setPersisted((prev) => {
        const linkedDungeonId = prev.activeTimers.deepRaid?.dungeonId ?? null;
        const nextDungeons = linkedDungeonId
          ? prev.dungeons.map((d) =>
              d.id === linkedDungeonId
                ? { ...d, focusedMinutesTotal: d.focusedMinutesTotal + Math.round(focusedMinutes) }
                : d,
            )
          : prev.dungeons;

        const nextHistory = appendHistoryEvent(prev.historyLog, {
          timestamp: nowMs,
          date: todayStr,
          category: 'QUEST',
          severity: 'SUCCESS',
          message: `[DEEP RAID CLEARED: ${Math.round(focusedMinutes)}m focused${activeRaid?.dungeonTitle ? ` on "${activeRaid.dungeonTitle}"` : ''}.]`,
        });

        return {
          ...prev,
          stats: result.stats,
          dailyCoreByDate: {
            ...prev.dailyCoreByDate,
            [todayStr]: result.record,
          },
          dungeons: nextDungeons,
          rpgBuffs: prev.rpgBuffs.goldRushActive
            ? { ...prev.rpgBuffs, goldRushActive: false }
            : prev.rpgBuffs,
          activeTimers: {
            ...prev.activeTimers,
            deepRaid: null,
          },
          biomarkers: {
            ...prev.biomarkers,
            bestFocusMinutes: Math.max(prev.biomarkers.bestFocusMinutes, Math.round(focusedMinutes)),
            lastUpdatedDate: todayStr,
          },
          historyLog: nextHistory,
        };
      });
      pushNotification(result.notification);
    },
    [persisted.activeTimers.deepRaid, persisted.rpgBuffs.goldRushActive, persisted.stats, dailyCoreToday, perks.intFocusMultiplier, todayStr, pushNotification],
  );

  const handleBailoutGlobalDeepRaid = (elapsedMinutes: number, reason: string) => {
    const nowMs = Date.now();
    emitFeedback('LOCK', 30);
    setPersisted((prev) => ({
      ...prev,
      activeTimers: {
        ...prev.activeTimers,
        deepRaid: null,
      },
      raidBailouts: recordRaidBailout(
        prev.raidBailouts,
        todayStr,
        elapsedMinutes,
        reason,
        nowMs,
      ),
      historyLog: appendHistoryEvent(prev.historyLog, {
        timestamp: nowMs,
        date: todayStr,
        category: 'BAILOUT',
        severity: 'WARNING',
        message: `[SYSTEM WARNING: Deep Raid emergency bailout after ${elapsedMinutes}m — Reason: "${reason.trim()}"]`,
      }),
    }));
  };

  // --- Layer 1 Daily Core Handlers ---
  const handleSetSkyCondition = (sky: SkyCondition) => {
    setPersisted((prev) => ({
      ...prev,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: {
          ...(prev.dailyCoreByDate[todayStr] ?? dailyCoreToday),
          c1SkyCondition: sky,
        },
      },
    }));
  };

  const handleStartSunlightTimer = (durationSeconds: number) => {
    emitFeedback('CLICK', 14);
    setPersisted((prev) => ({
      ...prev,
      activeTimers: {
        ...prev.activeTimers,
        sunlight: {
          startedAt: Date.now(),
          durationSeconds,
        },
      },
    }));
  };

  const handleCancelSunlightTimer = () => {
    setPersisted((prev) => ({
      ...prev,
      activeTimers: {
        ...prev.activeTimers,
        sunlight: null,
      },
    }));
  };

  const handleCompleteSunlight = useCallback(() => {
    const result = completeSunlightQuest(persisted.stats, dailyCoreToday);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
      activeTimers: {
        ...prev.activeTimers,
        sunlight: null,
      },
    }));
    pushNotification(result.notification);
  }, [persisted.stats, dailyCoreToday, todayStr, pushNotification]);

  const handleLogHydration = (deltaMl: number, markMineralSalt?: boolean) => {
    const result = logHydrationAction(
      persisted.stats,
      dailyCoreToday,
      persisted.profile,
      deltaMl,
      markMineralSalt,
    );
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    if (result.notification) pushNotification(result.notification);
    else emitFeedback('CLICK', 10);
  };

  const handleLogEarlyCaffeine = (timeLabel: string) => {
    const updated = logEarlyCaffeineAction(dailyCoreToday, timeLabel);
    setPersisted((prev) => ({
      ...prev,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: updated,
      },
    }));
  };

  const handleCompleteCaffeineBuffer = () => {
    const result = completeCaffeineBufferQuest(persisted.stats, dailyCoreToday);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    pushNotification(result.notification);
  };

  const handleCompleteCalisthenics = () => {
    const result = completeCalisthenicsQuest(persisted.stats, dailyCoreToday);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      calisthenicsNextDay: result.nextDay,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: {
          ...result.record,
          p2LastMovementAt: Date.now(),
        },
      },
    }));
    pushNotification(result.notification);
  };

  const handleLogSteps = (deltaSteps: number) => {
    const result = logStepsAction(
      persisted.stats,
      dailyCoreToday,
      persisted.stepProgression,
      deltaSteps,
      Date.now(),
    );
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      stepProgression: result.stepProgression,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    if (result.notification) pushNotification(result.notification);
    else emitFeedback('CLICK', 10);
  };

  const handleCompleteMorningBoot = () => {
    const result = completeMorningBootQuest(persisted.stats, dailyCoreToday);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    pushNotification(result.notification);
  };

  const handleToggleAmberMode = (active: boolean) => {
    setPersisted((prev) => ({
      ...prev,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: {
          ...(prev.dailyCoreByDate[todayStr] ?? dailyCoreToday),
          r1AmberModeActive: active,
        },
      },
    }));
  };

  const handleCompleteWarmLight = () => {
    const result = completeWarmLightQuest(persisted.stats, dailyCoreToday);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    pushNotification(result.notification);
  };

  const handleCompleteSleepWindow = (sleepHours: number) => {
    const result = completeSleepWindowQuest(persisted.stats, dailyCoreToday, sleepHours);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    pushNotification(result.notification);
  };

  const handleToggleGrayscaleMode = (active: boolean) => {
    setPersisted((prev) => ({
      ...prev,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: {
          ...(prev.dailyCoreByDate[todayStr] ?? dailyCoreToday),
          r3GrayscaleActive: active,
        },
      },
    }));
  };

  const handleCompleteShutdownCurfew = () => {
    const result = completeShutdownCurfewQuest(persisted.stats, dailyCoreToday);
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: {
        ...prev.dailyCoreByDate,
        [todayStr]: result.record,
      },
    }));
    pushNotification(result.notification);
  };

  // --- Layer 3 Penalty Zone & Customizable Core Finalize ---
  const handleFinalizeDailyCoreDay = () => {
    const result = finalizeDailyCoreWithPolicy({
      stats: persisted.stats,
      dailyCoreByDate: {
        ...persisted.dailyCoreByDate,
        [todayStr]: dailyCoreToday,
      },
      penaltyZone: persisted.penaltyZone,
      historyLog: persisted.historyLog,
      streak: persisted.streak,
      profile: persisted.profile,
      mandatoryIds: persisted.settings.mandatoryCoreIds,
      todayDateStr: todayStr,
      nowMs: Date.now(),
    });
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dailyCoreByDate: result.dailyCoreByDate,
      penaltyZone: result.penaltyZone,
      historyLog: result.historyLog,
      streak: result.streak,
    }));
    pushNotification(result.notification);
  };

  const handleAddSurvivalSquats = (delta: number) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => ({
      ...prev,
      penaltyZone: updateSurvivalSquats(prev.penaltyZone, delta, perks.survivalSquatTarget),
    }));
  };

  const handleStartMeditationTimer = () => {
    emitFeedback('CLICK', 15);
    setPersisted((prev) => ({
      ...prev,
      activeTimers: {
        ...prev.activeTimers,
        meditation: {
          startedAt: Date.now(),
          durationSeconds: perks.survivalMeditationSeconds,
        },
      },
    }));
  };

  const handleCancelMeditationTimer = () => {
    setPersisted((prev) => ({
      ...prev,
      activeTimers: {
        ...prev.activeTimers,
        meditation: null,
      },
    }));
  };

  const handleCompleteSurvivalQuest = useCallback(
    (option: SurvivalOption) => {
      const result = completeSurvivalQuest(
        persisted.stats,
        persisted.penaltyZone,
        persisted.historyLog,
        option,
        todayStr,
        Date.now(),
        perks.survivalSquatTarget,
      );
      setPersisted((prev) => ({
        ...prev,
        stats: result.stats,
        penaltyZone: result.penaltyZone,
        historyLog: result.historyLog,
        activeTimers: {
          ...prev.activeTimers,
          meditation: null,
        },
      }));
      pushNotification(result.notification);
    },
    [persisted.stats, persisted.penaltyZone, persisted.historyLog, todayStr, perks.survivalSquatTarget, pushNotification],
  );

  const handleDeployVitShield = () => {
    const result = deployVitStreakShield(
      persisted.stats,
      persisted.penaltyZone,
      perks.vitAvailableShields,
      persisted.vitShieldsUsed,
      persisted.historyLog,
      todayStr,
      Date.now(),
    );
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      penaltyZone: result.penaltyZone,
      vitShieldsUsed: result.vitShieldsUsed,
      historyLog: result.historyLog,
    }));
    pushNotification(result.notification);
  };

  const handleDeployIronWill = () => {
    const result = deployIronWillCharge(
      persisted.stats,
      persisted.penaltyZone,
      persisted.rpgBuffs,
      persisted.historyLog,
      todayStr,
      Date.now(),
    );
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      penaltyZone: result.penaltyZone,
      rpgBuffs: result.rpgBuffs,
      historyLog: result.historyLog,
    }));
    pushNotification(result.notification);
  };

  // --- Dungeons (Real-Life Projects) Handlers ---
  const handleCreateDungeon = (params: {
    title: string;
    description: string;
    rank: HunterTierRank;
    associatedStat: StatType;
    floorTitles: string[];
    deadlineDate: string | null;
  }) => {
    const gate = createDungeonProject(params);
    emitFeedback('DUNGEON', 25);
    setPersisted((prev) => ({
      ...prev,
      dungeons: [gate, ...prev.dungeons],
    }));
  };

  const handleToggleDungeonFloor = (dungeonId: string, floorId: string) => {
    const result = toggleDungeonFloorAction(
      persisted.stats,
      persisted.dungeons,
      persisted.rpgBuffs,
      persisted.historyLog,
      dungeonId,
      floorId,
      todayStr,
      Date.now(),
    );
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      dungeons: result.dungeons,
      rpgBuffs: result.rpgBuffs,
      historyLog: result.historyLog,
    }));
    pushNotification(result.notification);
  };

  const handleTogglePinDungeon = (dungeonId: string) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => ({
      ...prev,
      dungeons: prev.dungeons.map((d) => ({
        ...d,
        isPinned: d.id === dungeonId ? !d.isPinned : false,
      })),
    }));
  };

  const handleDeleteDungeon = (dungeonId: string) => {
    setPersisted((prev) => ({
      ...prev,
      dungeons: prev.dungeons.filter((d) => d.id !== dungeonId),
    }));
  };

  // --- Custom Quests Handlers ---
  const handleAddQuest = (
    name: string,
    difficulty: QuestDifficulty,
    isCounter: boolean,
    targetValue: number,
    associatedStat: StatType,
    cadence: 'DAILY' | 'WEEKLY',
  ) => {
    emitFeedback('CLICK', 14);
    setPersisted((prev) => ({
      ...prev,
      quests: [
        {
          id: prev.nextQuestId,
          name,
          difficulty,
          isCounter,
          targetValue: isCounter ? targetValue : 1,
          currentValue: 0,
          associatedStat,
          isCompleted: false,
          lastCompletedTimestamp: 0,
          cadence,
        },
        ...prev.quests,
      ],
      nextQuestId: prev.nextQuestId + 1,
    }));
  };

  const handleDeleteQuest = (questId: number) => {
    setPersisted((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== questId),
    }));
  };

  const handleToggleQuest = (questId: number) => {
    const result = completeCheckboxQuest(persisted.stats, persisted.quests, questId, Date.now());
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      quests: result.quests,
    }));
    pushNotification(result.notification);
  };

  const handleIncrementQuest = (questId: number, delta: number) => {
    const result = incrementCounterQuest(
      persisted.stats,
      persisted.quests,
      questId,
      delta,
      Date.now(),
    );
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      quests: result.quests,
    }));
    if (result.notification) pushNotification(result.notification);
    else emitFeedback('CLICK', 10);
  };

  // --- System Shop & Vault Pass Handlers ---
  const handleSaveBiomarkers = (nextBiomarkers: BiomarkerAssessment) => {
    setPersisted((prev) => ({
      ...prev,
      biomarkers: nextBiomarkers,
    }));
  };

  const handleLoadBlueprintPresets = () => {
    setPersisted((prev) => {
      const merged = mergeBlueprintPresets(prev.rewards, prev.nextRewardId);
      const enriched = merged.rewards.map((r) => ({
        ...r,
        durationMinutes:
          r.durationMinutes ??
          (r.presetCode === 'E2-Gaming'
            ? 60
            : r.presetCode === 'E2-Streaming'
              ? 60
              : r.presetCode === 'E2-Social'
                ? 30
                : undefined),
        linkedAppId:
          r.linkedAppId ??
          (r.presetCode === 'E2-Gaming'
            ? 'app-games'
            : r.presetCode === 'E2-Streaming'
              ? 'app-youtube'
              : r.presetCode === 'E2-Social'
                ? 'app-instagram'
                : undefined),
      }));
      return {
        ...prev,
        rewards: enriched,
        nextRewardId: merged.nextRewardId,
      };
    });
  };

  const handleUseFreeDistractionMinutes = (minutes: number) => {
    const nowMs = Date.now();
    emitFeedback('GOLD', 18);
    const freeSession: ActiveAppSession = {
      id: `free-${nowMs}`,
      appId: 'ALL_VAULT',
      appName: 'Dopamine Vault',
      kind: 'FREE_LEISURE',
      purpose: `SEN Shield Free Pass (${minutes}m)`,
      startedAt: nowMs,
      expiresAt: nowMs + minutes * 60 * 1000,
    };
    setPersisted((prev) => {
      const currentCore = prev.dailyCoreByDate[todayStr] ?? dailyCoreToday;
      const used = currentCore.freeDistractionMinutesUsed ?? 0;
      const nextUsed = Math.min(perks.senFreeDistractionMinutesPerDay, used + minutes);
      return {
        ...prev,
        activeAppSessions: [...prev.activeAppSessions, freeSession],
        dailyCoreByDate: {
          ...prev.dailyCoreByDate,
          [todayStr]: {
            ...currentCore,
            freeDistractionMinutesUsed: nextUsed,
          },
        },
      };
    });
  };

  const handleAddReward = (name: string, goldCost: number, durationMinutes?: number) => {
    setPersisted((prev) => ({
      ...prev,
      rewards: [
        {
          id: prev.nextRewardId,
          name,
          goldCost,
          purchaseCount: 0,
          durationMinutes,
        },
        ...prev.rewards,
      ],
      nextRewardId: prev.nextRewardId + 1,
    }));
  };

  const handleDeleteReward = (rewardId: number) => {
    setPersisted((prev) => ({
      ...prev,
      rewards: prev.rewards.filter((r) => r.id !== rewardId),
    }));
  };

  const handlePurchaseReward = (rewardId: number) => {
    const targetReward = persisted.rewards.find((r) => r.id === rewardId);
    const result = purchaseRewardAction(
      persisted.stats,
      persisted.rewards,
      rewardId,
      effectiveStoreDiscount,
    );
    const nowMs = Date.now();

    setPersisted((prev) => {
      let nextSessions = prev.activeAppSessions;
      if (result.notification && targetReward?.durationMinutes) {
        const cleanName = targetReward.name.replace(/^\[E2-[^\]]+\]\s*/, '');
        nextSessions = [
          ...prev.activeAppSessions,
          {
            id: `goldpass-${nowMs}`,
            appId: targetReward.linkedAppId ?? 'ALL_VAULT',
            appName: cleanName,
            kind: 'GOLD_PASS',
            purpose: `Purchased ${targetReward.durationMinutes}m Gold Pass`,
            startedAt: nowMs,
            expiresAt: nowMs + targetReward.durationMinutes * 60 * 1000,
          },
        ];
      }
      return {
        ...prev,
        stats: result.stats,
        rewards: result.rewards,
        activeAppSessions: nextSessions,
      };
    });
    pushNotification(result.notification);
  };

  const handlePurchaseRpgItem = (itemId: RpgShopItemId): string | null => {
    const result = purchaseRpgShopItem(
      persisted.stats,
      persisted.rpgBuffs,
      persisted.historyLog,
      itemId,
      todayStr,
      Date.now(),
    );
    if (result.error) {
      emitFeedback('LOCK', 20);
      return result.error;
    }
    setPersisted((prev) => ({
      ...prev,
      stats: result.stats,
      rpgBuffs: result.rpgBuffs,
      historyLog: result.historyLog,
    }));
    pushNotification(result.notification);
    return null;
  };

  const handleEquipTitle = (title: string) => {
    emitFeedback('QUEST', 18);
    setPersisted((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        equippedTitle: title,
      },
    }));
  };

  if (showOnboarding) {
    return (
      <OnboardingAwakeningScreen
        profile={persisted.profile}
        onSave={handleSaveProfile}
        onAcceptDefaults={handleAcceptProfileDefaults}
      />
    );
  }

  return (
    <div
      className={`rpg-canvas relative min-h-dvh text-[#E6EEF5] transition-all ${
        dailyCoreToday.r3GrayscaleActive ? 'grayscale' : ''
      }`}
    >
      {/* Subtle Runic Steel Atmospheric Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={runicBackdropImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-16"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#070B11]/86 via-[#070B11]/90 to-[#070B11]/95"
        />
      </div>

      {/* Circadian Amber Mode visual filter (R1) */}
      {dailyCoreToday.r1AmberModeActive && !dailyCoreToday.r3GrayscaleActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[60] bg-[#FF7A00]/16 mix-blend-screen"
        />
      )}

      {/* Desktop Left Dark Fantasy Steel Sidebar Rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#49637A]/30 lg:bg-[#0A1018]/95 lg:backdrop-blur-xl">
        {/* Brand Identity */}
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#22D3EE]/40 bg-[#0E1824]">
            <img
              src={shadowCrestImg}
              alt="Hunter's System Crest"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="font-display truncate text-sm font-bold tracking-wider text-white">
              HUNTER&apos;S SYSTEM
            </p>
            <p className="truncate text-xs text-[#677B8E]">System OS Launcher</p>
          </div>
        </div>

        {/* Hunter Mini Telemetry Strip */}
        <div className="rpg-stat-plate mx-4 rounded-xl px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-white">
              {persisted.profile.hunterName}
            </span>
            <span className="tabular-num shrink-0 text-[11px] font-semibold text-[#67E8F9]">
              {hunterRank}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#9FB0C2]">
            <span className="tabular-num">Lv. {persisted.stats.level}</span>
            <span className="text-white/20">·</span>
            <span className="tabular-num">
              {coreProgress.done}/{coreProgress.total} Core
            </span>
            <span className="text-white/20">·</span>
            <span
              className={`tabular-num font-semibold ${
                inGoldDebt ? 'text-[#FCA5A5]' : 'text-[#FDE047]'
              }`}
            >
              {persisted.stats.gold} G
            </span>
          </div>
        </div>

        {/* Primary 5-Tab Navigation */}
        <nav aria-label="Primary sections" className="mt-5 flex flex-1 flex-col gap-1 px-3">
          {NAV_ITEMS.map(({ tab, label, description, icon: Icon }) => {
            const isSelected = activeTab === tab;
            const isGoldTab = tab === ActiveTab.SHOP;
            const activeAccent = isGoldTab
              ? 'bg-[#261E0B] text-[#FDE047] border-[#EAB308]/45'
              : 'bg-[#122637] text-[#67E8F9] border-[#22D3EE]/45';
            const iconColor = isSelected
              ? isGoldTab
                ? 'text-[#EAB308]'
                : 'text-[#22D3EE]'
              : 'text-[#677B8E] group-hover:text-[#CBD5E1]';

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                aria-current={isSelected ? 'page' : undefined}
                className={`group flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-all duration-150 ${
                  isSelected
                    ? activeAccent
                    : 'border-transparent text-[#9FB0C2] hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 transition-colors ${iconColor}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{label}</span>
                    {tab === ActiveTab.QUESTS && persisted.penaltyZone.isActive && (
                      <AlertTriangle
                        className="h-3.5 w-3.5 text-[#EF4444]"
                        aria-label="Penalty Zone Active"
                      />
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[#677B8E]">{description}</p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Settings Trigger */}
        <div className="border-t border-white/[0.07] p-4">
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#546E88]/35 bg-[#121B26] px-3.5 py-2.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#22D3EE]/50 hover:text-white"
          >
            <Settings className="h-3.5 w-3.5 text-[#67E8F9]" aria-hidden="true" />
            <span>Settings &amp; Backup</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-h-dvh flex-col lg:pl-64">
        {/* Mobile Compact Top Header (56px height) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#49637A]/30 bg-[#0A1018]/92 px-4 backdrop-blur-xl lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-[#22D3EE]/35 bg-[#0E1824]">
              <img
                src={shadowCrestImg}
                alt="Hunter Crest"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display truncate text-sm font-bold text-white">
                {persisted.profile.hunterName}
              </p>
              <p className="tabular-num truncate text-[11px] text-[#9FB0C2]">
                {hunterRank} · Lv. {persisted.stats.level}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span
              className={`tabular-num text-xs font-bold ${
                inGoldDebt ? 'text-[#FCA5A5]' : 'text-[#FDE047]'
              }`}
            >
              {persisted.stats.gold} G
            </span>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label="Open System Settings"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#546E88]/35 bg-[#121B26] text-[#CBD5E1] transition-colors hover:text-white"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Active Visual Mode Banner (R1 Amber / R3 Grayscale) */}
        {(dailyCoreToday.r1AmberModeActive || dailyCoreToday.r3GrayscaleActive) && (
          <div className="border-b border-[#EAB308]/30 bg-[#1C1408]/95 px-4 py-2 text-xs text-[#FDE047] lg:px-8">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SunMoon className="h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
                <span className="font-medium">
                  {dailyCoreToday.r3GrayscaleActive
                    ? 'Night Detox Grayscale active (R3)'
                    : 'Circadian Amber filter active (R1)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (dailyCoreToday.r3GrayscaleActive) handleToggleGrayscaleMode(false);
                  if (dailyCoreToday.r1AmberModeActive) handleToggleAmberMode(false);
                }}
                className="cursor-pointer font-semibold text-white underline-offset-4 hover:underline"
              >
                Disable
              </button>
            </div>
          </div>
        )}

        {/* Primary Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {activeTab === ActiveTab.OS && (
            <OsHomeScreen
              stats={persisted.stats}
              profile={persisted.profile}
              ibadahToday={ibadahToday}
              prayerTimes={prayerTimes}
              dailyCoreToday={dailyCoreToday}
              penaltyZone={persisted.penaltyZone}
              managedApps={persisted.managedApps}
              activeAppSessions={persisted.activeAppSessions}
              dungeons={persisted.dungeons}
              streak={persisted.streak}
              settings={persisted.settings}
              isDeepRaidActive={persisted.activeTimers.deepRaid !== null}
              onTogglePrayer={handleTogglePrayer}
              onStartDeepRaid={handleStartDeepRaid}
              onStartIntentionalSession={handleStartIntentionalSession}
              onEndAppSession={handleEndAppSession}
              onNavigateTab={setActiveTab}
              onOpenSettings={() => setShowSettingsModal(true)}
            />
          )}

          {activeTab === ActiveTab.STATUS && (
            <StatusScreen
              stats={persisted.stats}
              profile={persisted.profile}
              dailyCoreToday={dailyCoreToday}
              stepProgression={persisted.stepProgression}
              penaltyZone={persisted.penaltyZone}
              historyLog={persisted.historyLog}
              biomarkers={persisted.biomarkers}
              perks={perks}
              rpgBuffs={persisted.rpgBuffs}
              streak={persisted.streak}
              todayStr={todayStr}
              onOpenCalibration={() => setShowProfileDialog(true)}
              onSaveBiomarkers={handleSaveBiomarkers}
            />
          )}

          {activeTab === ActiveTab.QUESTS && (
            <QuestScreen
              quests={persisted.quests}
              ibadahToday={ibadahToday}
              prayerTimes={prayerTimes}
              prayerSettings={persisted.prayerSettings}
              ibadahDebt={persisted.stats.ibadahDebt}
              dailyCoreToday={dailyCoreToday}
              profile={persisted.profile}
              strStat={persisted.stats.str}
              userGold={persisted.stats.gold}
              stepProgression={persisted.stepProgression}
              raidBailouts={persisted.raidBailouts}
              penaltyZone={persisted.penaltyZone}
              perks={perks}
              rpgBuffs={persisted.rpgBuffs}
              mandatoryCoreIds={persisted.settings.mandatoryCoreIds}
              activeTimers={persisted.activeTimers}
              onTogglePrayer={handleTogglePrayer}
              onFinalizeIbadahDay={handleFinalizeIbadahDay}
              onUpdatePrayerSettings={handleUpdatePrayerSettings}
              onCompleteQada={handleCompleteQada}
              onSetSkyCondition={handleSetSkyCondition}
              onStartSunlightTimer={handleStartSunlightTimer}
              onCancelSunlightTimer={handleCancelSunlightTimer}
              onCompleteSunlight={handleCompleteSunlight}
              onLogHydration={handleLogHydration}
              onLogEarlyCaffeine={handleLogEarlyCaffeine}
              onCompleteCaffeineBuffer={handleCompleteCaffeineBuffer}
              onCompleteCalisthenics={handleCompleteCalisthenics}
              onLogSteps={handleLogSteps}
              onStartDeepRaid={(mins) => handleStartDeepRaid(mins, null)}
              onCompleteMorningBoot={handleCompleteMorningBoot}
              onToggleAmberMode={handleToggleAmberMode}
              onCompleteWarmLight={handleCompleteWarmLight}
              onCompleteSleepWindow={handleCompleteSleepWindow}
              onToggleGrayscaleMode={handleToggleGrayscaleMode}
              onCompleteShutdownCurfew={handleCompleteShutdownCurfew}
              onFinalizeDailyCoreDay={handleFinalizeDailyCoreDay}
              onAddSurvivalSquats={handleAddSurvivalSquats}
              onStartMeditationTimer={handleStartMeditationTimer}
              onCancelMeditationTimer={handleCancelMeditationTimer}
              onCompleteSurvivalQuest={handleCompleteSurvivalQuest}
              onDeployVitShield={handleDeployVitShield}
              onDeployIronWill={handleDeployIronWill}
              onAddQuest={handleAddQuest}
              onDeleteQuest={handleDeleteQuest}
              onToggleQuest={handleToggleQuest}
              onIncrementQuest={handleIncrementQuest}
            />
          )}

          {activeTab === ActiveTab.DUNGEONS && (
            <DungeonsScreen
              dungeons={persisted.dungeons}
              huntersFocusActive={persisted.rpgBuffs.huntersFocusActive}
              onCreateDungeon={handleCreateDungeon}
              onToggleFloor={handleToggleDungeonFloor}
              onTogglePin={handleTogglePinDungeon}
              onDeleteDungeon={handleDeleteDungeon}
              onStartDungeonRaid={(mins, gate) => handleStartDeepRaid(mins, gate)}
            />
          )}

          {activeTab === ActiveTab.SHOP && (
            <ShopScreen
              rewards={persisted.rewards}
              userGold={persisted.stats.gold}
              userLevel={persisted.stats.level}
              isGoldFrozen={persisted.stats.isGoldFrozen}
              perks={perks}
              rpgBuffs={persisted.rpgBuffs}
              equippedTitle={persisted.stats.equippedTitle}
              unlockedTitles={persisted.unlockedTitles}
              freeDistractionMinutesUsed={dailyCoreToday.freeDistractionMinutesUsed ?? 0}
              onAddReward={handleAddReward}
              onDeleteReward={handleDeleteReward}
              onPurchaseReward={handlePurchaseReward}
              onPurchaseRpgItem={handlePurchaseRpgItem}
              onEquipTitle={handleEquipTitle}
              onLoadBlueprintPresets={handleLoadBlueprintPresets}
              onUseFreeDistractionMinutes={handleUseFreeDistractionMinutes}
            />
          )}
        </main>

        {/* Mobile Dark Steel Bottom 5-Tab Bar (64px height) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#49637A]/35 bg-[#0A1018]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        >
          <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center gap-0.5">
            {NAV_ITEMS.map(({ tab, label, icon: Icon }) => {
              const isSelected = activeTab === tab;
              const isGoldTab = tab === ActiveTab.SHOP;
              const activeText = isGoldTab ? 'text-[#FDE047]' : 'text-[#67E8F9]';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`relative flex h-full min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1 pt-1 transition-colors ${
                    isSelected ? activeText : 'text-[#677B8E] hover:text-[#CBD5E1]'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-0 h-[2px] w-8 rounded-b-full ${
                        isGoldTab ? 'bg-[#EAB308]' : 'bg-[#22D3EE]'
                      }`}
                    />
                  )}
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-[10px] font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Global Persistent Deep Raid Focus Lock Overlay */}
        {persisted.activeTimers.deepRaid && (
          <DeepRaidOverlay
            startedAt={persisted.activeTimers.deepRaid.startedAt}
            durationMinutes={persisted.activeTimers.deepRaid.durationMinutes}
            dungeonTitle={persisted.activeTimers.deepRaid.dungeonTitle}
            intFocusMultiplier={perks.intFocusMultiplier}
            goldRushActive={persisted.rpgBuffs.goldRushActive}
            onCompleteRaid={handleCompleteGlobalDeepRaid}
            onConfirmBailout={handleBailoutGlobalDeepRaid}
          />
        )}

        <NotificationOverlays
          notification={notification}
          onDismiss={() => setNotification(null)}
        />

        {showSettingsModal && (
          <SettingsModal
            hunterName={persisted.profile.hunterName}
            settings={persisted.settings}
            managedApps={persisted.managedApps}
            onUpdateSettings={handleUpdateSettings}
            onOpenCalibrate={() => setShowProfileDialog(true)}
            onUpdateAppTier={handleUpdateAppTier}
            onAddManagedApp={handleAddManagedApp}
            onDeleteManagedApp={handleDeleteManagedApp}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetToZero={handleResetToZero}
            onDismiss={() => setShowSettingsModal(false)}
          />
        )}

        {showProfileDialog && (
          <ProfileCalibrationDialog
            profile={persisted.profile}
            isOnboarding={!persisted.profile.onboardingCompleted}
            onDismiss={
              persisted.profile.onboardingCompleted
                ? () => setShowProfileDialog(false)
                : handleAcceptProfileDefaults
            }
            onSave={handleSaveProfile}
            onAcceptDefaults={handleAcceptProfileDefaults}
          />
        )}
      </div>
    </div>
  );
}

export default App;
