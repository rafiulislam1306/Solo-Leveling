import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  Compass,
  Plus,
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
  EnergyMode,
  HunterProfile,
  HunterTierRank,
  ManagedApp,
  PersistedSystemState,
  PrayerLocationSettings,
  PrayerName,
  PrimaryMissionConfig,
  QuestCadence,
  QuestDifficulty,
  RpgShopItemId,
  SkyCondition,
  SpiralActionTaken,
  SpiralTrigger,
  StatType,
  SurvivalOption,
  SystemNotification,
  UserSettings,
} from './types/system';
import {
  clearCompletedOneTimeQuests,
  completeCheckboxQuest,
  completeQadaDebt,
  createDefaultIbadah,
  editQuestAction,
  finalizeIbadahDay,
  getHunterRank,
  getLocalDateString,
  incrementCounterQuest,
  purchaseRewardAction,
  reopenQuestAction,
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
  calculateDiscountedRewardCost,
  computeActiveStatPerks,
  mergeBlueprintPresets,
} from './logic/rankAndPerksEngine';
import {
  addFloorToDungeon,
  computeUnlockedTitles,
  countMandatoryCoreProgress,
  createDungeonProject,
  deleteDungeonFloor,
  deployIronWillCharge,
  finalizeDailyCoreWithPolicy,
  purchaseRpgShopItem,
  reopenDungeonProject,
  toggleDungeonFloorAction,
  updateConsistencyStreak,
  updateDungeonFloor,
  updateDungeonProject,
} from './logic/systemOsEngine';
import {
  computeSleepWindowHours,
  createDefaultDailyCoachPlan,
  dismissWelcomeBackWithReason,
  evaluateCoachPillars,
  logSpiralIntervention,
} from './logic/adaptiveCoachEngine';
import { playSystemChime, triggerHaptic } from './logic/soundEngine';
import { getFormattedPrayerTimes } from './logic/prayerTimeCalculator';
import {
  exportStateToBackupJson,
  importStateFromBackupJson,
  loadPersistedStateWithNotifications,
  resetToZeroState,
  savePersistedState,
} from './logic/storage';
import {
  adjustSleepWakeSession,
  buildBaselinePreviewSession,
} from './logic/sleepWakeEngine';
import {
  computeAppBadgeCount,
  evaluateBackgroundAlerts,
  reconcileStateOnResume,
} from './logic/backgroundEngine';
import {
  createCrossTabSync,
  dispatchOsNotification,
  flushLastActiveTimestamp,
  loadSentAlertKeys,
  requestPersistentStorage,
  saveSentAlertKeys,
  syncAppBadge,
} from './logic/backgroundRuntime';
import { computeBiologicalSchedule } from './logic/profileEngine';
import { isExtendedLockoutActive } from './logic/penaltyEngine';
import { DeepRaidOverlay } from './components/DeepRaidOverlay';
import { NotificationOverlays } from './components/NotificationOverlays';
import { OnboardingAwakeningScreen } from './components/OnboardingAwakeningScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ProfileCalibrationDialog } from './components/ProfileCalibrationDialog';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { SystemAwakeningModal } from './components/SystemAwakeningModal';
import { PauseSpiralModal } from './components/PauseSpiralModal';
import { QuickCaptureModal, QuickCaptureTab } from './components/QuickCaptureModal';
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
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('GENERAL');
  const [manualBriefingOpen, setManualBriefingOpen] = useState<boolean>(false);
  const [showPauseSpiral, setShowPauseSpiral] = useState<boolean>(false);
  const [quickCapture, setQuickCapture] = useState<{
    open: boolean;
    tab: QuickCaptureTab;
    projectId: string | null;
  }>({ open: false, tab: 'TASK', projectId: null });

  const openQuickCapture = (tab: QuickCaptureTab = 'TASK', projectId: string | null = null) => {
    setQuickCapture({ open: true, tab, projectId });
  };

  const openSettingsAt = (tab: SettingsTab = 'GENERAL') => {
    setSettingsInitialTab(tab);
    setShowSettingsModal(true);
  };

  const prayerTimes = useMemo(
    () => getFormattedPrayerTimes(new Date(), persisted.prayerSettings),
    [todayStr, persisted.prayerSettings],
  );

  const persistedRef = useRef<PersistedSystemState>(persisted);
  persistedRef.current = persisted;
  const todayStrRef = useRef<string>(todayStr);
  todayStrRef.current = todayStr;
  const prayerTimesRef = useRef(prayerTimes);
  prayerTimesRef.current = prayerTimes;
  const sentAlertKeysRef = useRef<string[]>(loadSentAlertKeys());
  const crossTabSyncRef = useRef<ReturnType<typeof createCrossTabSync> | null>(null);
  const suppressBroadcastRef = useRef<boolean>(false);

  // Persist every state change to localStorage & notify any sibling open tabs
  useEffect(() => {
    savePersistedState(persisted);
    if (suppressBroadcastRef.current) {
      suppressBroadcastRef.current = false;
      return;
    }
    crossTabSyncRef.current?.broadcast(Date.now());
  }, [persisted]);

  // Request persistent storage once silently so mobile browsers don't evict offline PWA state
  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  // Cross-tab state sync so opening a notification or second tab stays in sync
  useEffect(() => {
    const sync = createCrossTabSync(() => {
      suppressBroadcastRef.current = true;
      const reloaded = loadPersistedStateWithNotifications();
      setPersisted(reloaded.state);
      setTodayStr(getLocalDateString());
    });
    crossTabSyncRef.current = sync;
    return () => {
      sync.close();
      crossTabSyncRef.current = null;
    };
  }, []);

  // Unified Background Engine: alerts, immediate resume catch-up, midnight rollover,
  // expired app session cleanup, and synchronous pagehide timestamp flush.
  useEffect(() => {
    const runBackgroundCheck = () => {
      const now = new Date();
      const snapshot = persistedRef.current;

      // 1. Evaluate deduplicated background OS notifications before pruning expired sessions
      const evaluation = evaluateBackgroundAlerts({
        state: snapshot,
        prayerTimes: prayerTimesRef.current,
        sentAlertKeys: sentAlertKeysRef.current,
        now,
      });
      if (
        evaluation.nextSentKeys.length !== sentAlertKeysRef.current.length ||
        evaluation.alertsToSend.length > 0
      ) {
        sentAlertKeysRef.current = evaluation.nextSentKeys;
        saveSentAlertKeys(evaluation.nextSentKeys);
      }
      for (const alert of evaluation.alertsToSend) {
        void dispatchOsNotification(alert);
      }

      // 2. Reconcile midnight rollover, expired app sessions, and sleep/wake gaps immediately
      const resumed = reconcileStateOnResume(snapshot, todayStrRef.current, now);
      if (resumed.todayStr !== todayStrRef.current) {
        setTodayStr(resumed.todayStr);
      }
      if (resumed.startupNotification) {
        setNotification(resumed.startupNotification);
      }
      if (resumed.changed) {
        setPersisted(resumed.state);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') {
        const nowMs = Date.now();
        flushLastActiveTimestamp(persistedRef.current, nowMs);
        setPersisted((prev) => ({
          ...prev,
          sleepWake: {
            ...prev.sleepWake,
            lastActiveAtMs: nowMs,
          },
        }));
        return;
      }
      runBackgroundCheck();
    };

    const handlePageHide = () => {
      flushLastActiveTimestamp(persistedRef.current, Date.now());
    };

    const intervalId = window.setInterval(runBackgroundCheck, 15_000);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', runBackgroundCheck);
    window.addEventListener('pageshow', runBackgroundCheck);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', runBackgroundCheck);
      window.removeEventListener('pageshow', runBackgroundCheck);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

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

  const coachPlanToday =
    persisted.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);

  // Keep installed PWA Home Screen App Badge synced with remaining core + Ibadah debt
  useEffect(() => {
    const badgeCount = computeAppBadgeCount(
      dailyCoreToday,
      persisted.profile,
      persisted.settings.mandatoryCoreIds,
      persisted.stats.ibadahDebt,
      persisted.settings.ibadahEnabled,
    );
    void syncAppBadge(badgeCount, persisted.settings.background.appBadgeEnabled);
  }, [
    dailyCoreToday,
    persisted.profile,
    persisted.settings.mandatoryCoreIds,
    persisted.stats.ibadahDebt,
    persisted.settings.ibadahEnabled,
    persisted.settings.background.appBadgeEnabled,
  ]);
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

  // --- Adaptive Coach Handlers ---
  const syncCoachStreak = (
    prev: PersistedSystemState,
    nextPlan: PersistedSystemState['coach']['dailyPlansByDate'][string],
    nextCore: PersistedSystemState['dailyCoreByDate'][string],
  ) => {
    const evalRes = evaluateCoachPillars(nextPlan, prev.coach.mission, nextCore);
    if (evalRes.isDayWin) {
      return updateConsistencyStreak(prev.streak, todayStr, true);
    }
    return prev.streak;
  };

  const handleSetEnergyMode = (mode: EnergyMode) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      const nextPlan = { ...currentPlan, energyMode: mode };
      const currentCore = prev.dailyCoreByDate[todayStr] ?? dailyCoreToday;
      return {
        ...prev,
        streak: syncCoachStreak(prev, nextPlan, currentCore),
        coach: {
          ...prev.coach,
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: nextPlan,
          },
        },
      };
    });
  };

  const handleIncrementOutreach = (delta: number) => {
    emitFeedback(delta > 0 ? 'QUEST' : 'CLICK', 14);
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      const nextCount = Math.max(0, currentPlan.outreachDone + delta);
      const nextPlan = { ...currentPlan, outreachDone: nextCount };
      const currentCore = prev.dailyCoreByDate[todayStr] ?? dailyCoreToday;
      return {
        ...prev,
        streak: syncCoachStreak(prev, nextPlan, currentCore),
        coach: {
          ...prev.coach,
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: nextPlan,
          },
        },
      };
    });
  };

  const handleUpdateMorningStep = (step: string) => {
    emitFeedback('CLICK', 10);
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      return {
        ...prev,
        coach: {
          ...prev.coach,
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: { ...currentPlan, morningStep: step },
          },
        },
      };
    });
  };

  const handleLockNightMission = (tomorrowStep: string) => {
    emitFeedback('QUEST', 18);
    const nowMs = Date.now();
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      const nextPlan = {
        ...currentPlan,
        tomorrowStep,
        nightLockCompleted: true,
      };
      const currentCore = prev.dailyCoreByDate[todayStr] ?? dailyCoreToday;
      return {
        ...prev,
        streak: syncCoachStreak(prev, nextPlan, currentCore),
        historyLog: appendHistoryEvent(prev.historyLog, {
          timestamp: nowMs,
          date: todayStr,
          category: 'OS',
          severity: 'SUCCESS',
          message: `[NIGHT MISSION LOCKED: Tomorrow's 6 AM step set to "${tomorrowStep}".]`,
        }),
        coach: {
          ...prev.coach,
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: nextPlan,
          },
        },
      };
    });
  };

  const handleHonorSleepCutoff = () => {
    emitFeedback('QUEST', 18);
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      const nextPlan = { ...currentPlan, cutoffHonored: true };
      const currentCore = prev.dailyCoreByDate[todayStr] ?? dailyCoreToday;
      const nextCore = currentCore.r3Completed
        ? currentCore
        : { ...currentCore, r3Completed: true, r3PcShutdownVerified: true };
      return {
        ...prev,
        streak: syncCoachStreak(prev, nextPlan, nextCore),
        dailyCoreByDate: {
          ...prev.dailyCoreByDate,
          [todayStr]: nextCore,
        },
        coach: {
          ...prev.coach,
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: nextPlan,
          },
        },
      };
    });
  };

  const handleStartPlannedLeisure = (minutes: number, label: string = 'Planned Guilt-Free Leisure') => {
    const nowMs = Date.now();
    emitFeedback('GOLD', 16);
    const session: ActiveAppSession = {
      id: `leisure-${nowMs}`,
      appId: 'ALL_VAULT',
      appName: 'Planned Rest',
      kind: 'FREE_LEISURE',
      purpose: `${label} (${minutes}m)`,
      startedAt: nowMs,
      expiresAt: nowMs + minutes * 60 * 1000,
    };
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      return {
        ...prev,
        activeAppSessions: [
          ...prev.activeAppSessions.filter((s) => s.kind !== 'FREE_LEISURE'),
          session,
        ],
        coach: {
          ...prev.coach,
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: {
              ...currentPlan,
              plannedLeisureMinutes: minutes,
              plannedLeisureUsed: true,
            },
          },
        },
      };
    });
  };

  const handlePauseSpiralExit = (trigger: SpiralTrigger, action: SpiralActionTaken) => {
    const nowMs = Date.now();
    setShowPauseSpiral(false);
    setPersisted((prev) => ({
      ...prev,
      coach: logSpiralIntervention(prev.coach, trigger, action, todayStr, nowMs),
      historyLog: appendHistoryEvent(prev.historyLog, {
        timestamp: nowMs,
        date: todayStr,
        category: 'OS',
        severity: 'INFO',
        message: `[SPIRAL PAUSED: Caught "${trigger}" and chose ${action === 'MICRO_WIN_5M' ? '5m Micro-Win' : action === 'COOLDOWN_15M' ? '15m Guilt-Free Cool-Down' : 'Step Away Reset'}.]`,
      }),
    }));
    if (action === 'MICRO_WIN_5M') {
      const activeDungeons = persisted.dungeons.filter((d) => !d.isCleared);
      const pinnedGate = activeDungeons.find((d) => d.isPinned) ?? activeDungeons[0] ?? null;
      handleStartDeepRaid(5, pinnedGate);
    } else if (action === 'COOLDOWN_15M') {
      handleStartPlannedLeisure(15, 'Cool-Down Break');
    } else {
      emitFeedback('QUEST', 16);
    }
  };

  const handleDismissWelcomeBack = (reason: SpiralTrigger | null, startTenMinRestart?: boolean) => {
    const nowMs = Date.now();
    emitFeedback('QUEST', 16);
    setPersisted((prev) => ({
      ...prev,
      coach: dismissWelcomeBackWithReason(prev.coach, reason, todayStr, nowMs),
    }));
    if (startTenMinRestart) {
      const activeDungeons = persisted.dungeons.filter((d) => !d.isCleared);
      const pinnedGate = activeDungeons.find((d) => d.isPinned) ?? activeDungeons[0] ?? null;
      handleStartDeepRaid(10, pinnedGate);
    }
  };

  const handleUpdateMission = (nextMission: PrimaryMissionConfig) => {
    emitFeedback('QUEST', 14);
    const derivedSleep = Math.max(
      3,
      Math.min(12, computeSleepWindowHours(nextMission.bedCutoff24, nextMission.wakeTarget24)),
    );
    setPersisted((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        bedtime: nextMission.bedCutoff24,
        sleepHours: derivedSleep,
      },
      coach: {
        ...prev.coach,
        mission: nextMission,
      },
    }));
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

  const handleDirectUnlockVaultApp = (app: ManagedApp): boolean => {
    if (persisted.stats.isGoldFrozen || persisted.stats.gold < 0) return false;
    const baseCost = app.passCostGold ?? 40;
    const cost = calculateDiscountedRewardCost(baseCost, effectiveStoreDiscount);
    if (persisted.stats.gold < cost) return false;
    const durationMin = app.passDurationMinutes ?? 30;
    const nowMs = Date.now();
    emitFeedback('GOLD', 22);
    setPersisted((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        gold: prev.stats.gold - cost,
      },
      activeAppSessions: [
        ...prev.activeAppSessions.filter((s) => s.appId !== app.id),
        {
          id: `vault-${nowMs}`,
          appId: app.id,
          appName: app.name,
          kind: 'GOLD_PASS',
          purpose: `Direct ${durationMin}m Vault Unlock (-${cost} G)`,
          startedAt: nowMs,
          expiresAt: nowMs + durationMin * 60 * 1000,
        },
      ],
      historyLog: appendHistoryEvent(prev.historyLog, {
        timestamp: nowMs,
        date: todayStr,
        category: 'OS',
        severity: 'INFO',
        message: `[SYSTEM OS VAULT: Unlocked "${app.name}" for ${durationMin}m (-${cost} G).]`,
      }),
    }));
    return true;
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

        const nextDailyCoreByDate = {
          ...prev.dailyCoreByDate,
          [todayStr]: result.record,
        };
        const currentPlan =
          prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
        const coachEval = evaluateCoachPillars(currentPlan, prev.coach.mission, result.record);
        const nextStreak =
          prev.settings.coachingMode === 'ADAPTIVE_COACH' && coachEval.isDayWin
            ? updateConsistencyStreak(prev.streak, todayStr, true)
            : prev.streak;

        return {
          ...prev,
          stats: result.stats,
          streak: nextStreak,
          dailyCoreByDate: nextDailyCoreByDate,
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
      coachingMode: persisted.settings.coachingMode,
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
    setAsPrimaryMission?: boolean;
  }) => {
    const gate = createDungeonProject(params);
    if (params.setAsPrimaryMission) {
      gate.isPinned = true;
    }
    emitFeedback('DUNGEON', 25);
    setPersisted((prev) => {
      const nextDungeons = params.setAsPrimaryMission
        ? [gate, ...prev.dungeons.map((d) => ({ ...d, isPinned: false }))]
        : [gate, ...prev.dungeons];
      const nextCoach = params.setAsPrimaryMission
        ? {
            ...prev.coach,
            mission: {
              ...prev.coach.mission,
              title: gate.title,
            },
          }
        : prev.coach;
      return {
        ...prev,
        dungeons: nextDungeons,
        coach: nextCoach,
      };
    });
  };

  const handleUpdateDungeon = (
    dungeonId: string,
    patch: {
      title: string;
      description: string;
      rank: HunterTierRank;
      associatedStat: StatType;
      deadlineDate: string | null;
    },
  ) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => ({
      ...prev,
      dungeons: updateDungeonProject(prev.dungeons, dungeonId, patch),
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

  const handleAddDungeonFloor = (dungeonId: string, floorTitle: string) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => ({
      ...prev,
      dungeons: addFloorToDungeon(prev.dungeons, dungeonId, floorTitle, Date.now()),
    }));
  };

  const handleUpdateDungeonFloor = (dungeonId: string, floorId: string, newTitle: string) => {
    emitFeedback('CLICK', 10);
    setPersisted((prev) => ({
      ...prev,
      dungeons: updateDungeonFloor(prev.dungeons, dungeonId, floorId, newTitle),
    }));
  };

  const handleDeleteDungeonFloor = (dungeonId: string, floorId: string) => {
    emitFeedback('CLICK', 10);
    setPersisted((prev) => ({
      ...prev,
      dungeons: deleteDungeonFloor(prev.dungeons, dungeonId, floorId),
    }));
  };

  const handleReopenDungeon = (dungeonId: string) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => ({
      ...prev,
      dungeons: reopenDungeonProject(prev.dungeons, dungeonId),
    }));
  };

  const handleFocusDungeonAsMission = (dungeon: DungeonProject) => {
    emitFeedback('QUEST', 18);
    const nextFloor = dungeon.floors.find((f) => !f.completed);
    setPersisted((prev) => {
      const currentPlan =
        prev.coach.dailyPlansByDate[todayStr] ?? createDefaultDailyCoachPlan(todayStr);
      return {
        ...prev,
        dungeons: prev.dungeons.map((d) => ({
          ...d,
          isPinned: d.id === dungeon.id,
        })),
        coach: {
          ...prev.coach,
          mission: {
            ...prev.coach.mission,
            title: dungeon.title,
          },
          dailyPlansByDate: {
            ...prev.coach.dailyPlansByDate,
            [todayStr]: nextFloor
              ? { ...currentPlan, morningStep: nextFloor.title }
              : currentPlan,
          },
        },
      };
    });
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
      quests: prev.quests.map((q) => (q.projectId === dungeonId ? { ...q, projectId: null } : q)),
    }));
  };

  // --- Custom Quests & Tasks Handlers ---
  const handleAddQuest = (params: {
    name: string;
    difficulty: QuestDifficulty;
    isCounter: boolean;
    targetValue: number;
    associatedStat: StatType;
    cadence: QuestCadence;
    dueDate: string | null;
    projectId: string | null;
  }) => {
    const cleanName = params.name.trim();
    if (!cleanName) return;
    emitFeedback('CLICK', 14);
    setPersisted((prev) => ({
      ...prev,
      quests: [
        {
          id: prev.nextQuestId,
          name: cleanName,
          difficulty: params.difficulty,
          isCounter: params.isCounter,
          targetValue: params.isCounter ? Math.max(1, params.targetValue) : 1,
          currentValue: 0,
          associatedStat: params.associatedStat,
          isCompleted: false,
          lastCompletedTimestamp: 0,
          cadence: params.cadence,
          dueDate: params.dueDate,
          projectId: params.projectId,
          rewardClaimedPeriod: null,
        },
        ...prev.quests,
      ],
      nextQuestId: prev.nextQuestId + 1,
    }));
  };

  const handleQuickAddHomeTask = (title: string) => {
    handleAddQuest({
      name: title,
      difficulty: QuestDifficulty.EASY,
      isCounter: false,
      targetValue: 1,
      associatedStat: StatType.INT,
      cadence: 'ONCE',
      dueDate: null,
      projectId: null,
    });
  };

  const handleEditQuest = (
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
  ) => {
    emitFeedback('CLICK', 12);
    setPersisted((prev) => ({
      ...prev,
      quests: editQuestAction(prev.quests, questId, patch),
    }));
  };

  const handleReopenQuest = (questId: number) => {
    emitFeedback('CLICK', 10);
    setPersisted((prev) => ({
      ...prev,
      quests: reopenQuestAction(prev.quests, questId),
    }));
  };

  const handleClearCompletedOneTime = () => {
    emitFeedback('CLICK', 10);
    setPersisted((prev) => ({
      ...prev,
      quests: clearCompletedOneTimeQuests(prev.quests),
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

        {/* Universal + Quick Add Task / Project / Mission CTA */}
        <div className="mt-4 px-4">
          <button
            type="button"
            onClick={() => openQuickCapture('TASK')}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#67E8F9]/60 bg-gradient-to-b from-[#22D3EE] to-[#0891B2] px-3.5 py-2.5 text-xs font-bold tracking-wide text-[#041118] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_rgba(34,211,238,0.2)] transition-all hover:brightness-110 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Quick Add Task / Project</span>
          </button>
        </div>

        {/* Primary 5-Tab Navigation */}
        <nav aria-label="Primary sections" className="mt-4 flex flex-1 flex-col gap-1 px-3">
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
                    {tab === ActiveTab.QUESTS &&
                      persisted.settings.coachingMode === 'STRICT_SYSTEM' &&
                      persisted.penaltyZone.isActive && (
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

        {/* Sidebar Footer Settings & PWA Install */}
        <div className="flex flex-col gap-2 border-t border-white/[0.07] p-4">
          <PWAInstallButton variant="full" />
          <button
            type="button"
            onClick={() => openSettingsAt('GENERAL')}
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

          <div className="flex shrink-0 items-center gap-2">
            <PWAInstallButton variant="compact" />
            <span
              className={`tabular-num text-xs font-bold ${
                inGoldDebt ? 'text-[#FCA5A5]' : 'text-[#FDE047]'
              }`}
            >
              {persisted.stats.gold} G
            </span>
            <button
              type="button"
              onClick={() => openQuickCapture('TASK')}
              aria-label="Quick add task or project"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#22D3EE]/55 bg-[#122E40] text-[#67E8F9] transition-colors hover:border-[#22D3EE] hover:text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => openSettingsAt('GENERAL')}
              aria-label="Open System Settings"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#546E88]/35 bg-[#121B26] text-[#CBD5E1] transition-colors hover:text-white"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>
        <OfflineIndicator />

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
              quests={persisted.quests}
              streak={persisted.streak}
              settings={persisted.settings}
              sleepWake={persisted.sleepWake}
              isDeepRaidActive={persisted.activeTimers.deepRaid !== null}
              effectiveStoreDiscount={effectiveStoreDiscount}
              remainingFreeDistractionMinutes={Math.max(
                0,
                perks.senFreeDistractionMinutesPerDay -
                  (dailyCoreToday.freeDistractionMinutesUsed ?? 0),
              )}
              onTogglePrayer={handleTogglePrayer}
              onQuickHydrate={(deltaMl) => handleLogHydration(deltaMl)}
              onQuickVerifyCurfew={handleCompleteShutdownCurfew}
              onToggleDungeonFloor={handleToggleDungeonFloor}
              onStartDeepRaid={handleStartDeepRaid}
              onStartIntentionalSession={handleStartIntentionalSession}
              onDirectUnlockVaultApp={handleDirectUnlockVaultApp}
              onUseFreeDistractionMinutes={handleUseFreeDistractionMinutes}
              onEndAppSession={handleEndAppSession}
              onNavigateTab={setActiveTab}
              onOpenSettings={openSettingsAt}
              onOpenMorningBriefing={() => setManualBriefingOpen(true)}
              onQuickAddTask={handleQuickAddHomeTask}
              onToggleQuest={handleToggleQuest}
              onReopenQuest={handleReopenQuest}
              onIncrementQuest={handleIncrementQuest}
              onOpenQuickCapture={openQuickCapture}
              coach={persisted.coach}
              planToday={coachPlanToday}
              dailyCoreByDate={persisted.dailyCoreByDate}
              todayStr={todayStr}
              onSetEnergyMode={handleSetEnergyMode}
              onIncrementOutreach={handleIncrementOutreach}
              onUpdateMorningStep={handleUpdateMorningStep}
              onLockNightMission={handleLockNightMission}
              onHonorSleepCutoff={handleHonorSleepCutoff}
              onStartPlannedLeisure={(mins) => handleStartPlannedLeisure(mins)}
              onOpenPauseSpiral={() => setShowPauseSpiral(true)}
              onDismissWelcomeBack={handleDismissWelcomeBack}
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
              dungeons={persisted.dungeons}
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
              coachingMode={persisted.settings.coachingMode}
              ibadahEnabled={persisted.settings.ibadahEnabled}
              onOpenSettings={() => openSettingsAt('GENERAL')}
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
              onEditQuest={handleEditQuest}
              onReopenQuest={handleReopenQuest}
              onClearCompletedOneTime={handleClearCompletedOneTime}
              onDeleteQuest={handleDeleteQuest}
              onToggleQuest={handleToggleQuest}
              onIncrementQuest={handleIncrementQuest}
            />
          )}

          {activeTab === ActiveTab.DUNGEONS && (
            <DungeonsScreen
              dungeons={persisted.dungeons}
              quests={persisted.quests}
              activeMissionTitle={persisted.coach.mission.title}
              huntersFocusActive={persisted.rpgBuffs.huntersFocusActive}
              onCreateDungeon={handleCreateDungeon}
              onUpdateDungeon={handleUpdateDungeon}
              onToggleFloor={handleToggleDungeonFloor}
              onAddFloor={handleAddDungeonFloor}
              onUpdateFloor={handleUpdateDungeonFloor}
              onDeleteFloor={handleDeleteDungeonFloor}
              onReopenDungeon={handleReopenDungeon}
              onTogglePin={handleTogglePinDungeon}
              onFocusAsMission={handleFocusDungeonAsMission}
              onQuickAddProjectTask={(projectId) => openQuickCapture('TASK', projectId)}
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
        {persisted.activeTimers.deepRaid && (() => {
          const linkedGate = persisted.activeTimers.deepRaid.dungeonId
            ? persisted.dungeons.find((d) => d.id === persisted.activeTimers.deepRaid?.dungeonId)
            : null;
          const nextFloor = linkedGate?.floors.find((f) => !f.completed) ?? null;
          return (
            <DeepRaidOverlay
              startedAt={persisted.activeTimers.deepRaid.startedAt}
              durationMinutes={persisted.activeTimers.deepRaid.durationMinutes}
              dungeonTitle={persisted.activeTimers.deepRaid.dungeonTitle}
              activeFloorTitle={nextFloor ? nextFloor.title : null}
              intFocusMultiplier={perks.intFocusMultiplier}
              goldRushActive={persisted.rpgBuffs.goldRushActive}
              wakeLockEnabled={persisted.settings.background.wakeLockDuringRaid}
              onCompleteRaid={handleCompleteGlobalDeepRaid}
              onConfirmBailout={handleBailoutGlobalDeepRaid}
            />
          );
        })()}

        <NotificationOverlays
          notification={notification}
          onDismiss={() => setNotification(null)}
        />

        {showPauseSpiral && (
          <PauseSpiralModal
            missionTitle={persisted.coach.mission.title}
            onSelectExit={handlePauseSpiralExit}
            onDismiss={() => setShowPauseSpiral(false)}
          />
        )}

        {quickCapture.open && (
          <QuickCaptureModal
            initialTab={quickCapture.tab}
            dungeons={persisted.dungeons}
            mission={persisted.coach.mission}
            defaultProjectId={quickCapture.projectId}
            onAddQuest={handleAddQuest}
            onCreateDungeon={handleCreateDungeon}
            onUpdateMission={handleUpdateMission}
            onDismiss={() => setQuickCapture((prev) => ({ ...prev, open: false }))}
          />
        )}

        {showSettingsModal && (
          <SettingsModal
            hunterName={persisted.profile.hunterName}
            settings={persisted.settings}
            managedApps={persisted.managedApps}
            autoDetectSleepEnabled={persisted.sleepWake.autoDetectEnabled}
            mission={persisted.coach.mission}
            initialSection={settingsInitialTab}
            onUpdateSettings={handleUpdateSettings}
            onUpdateMission={handleUpdateMission}
            onToggleAutoDetectSleep={(enabled) =>
              setPersisted((prev) => ({
                ...prev,
                sleepWake: { ...prev.sleepWake, autoDetectEnabled: enabled },
              }))
            }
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

        {!showOnboarding &&
          !persisted.activeTimers.deepRaid &&
          (() => {
            const todaySession =
              persisted.sleepWake.todaySession &&
              persisted.sleepWake.todaySession.date === todayStr
                ? persisted.sleepWake.todaySession
                : null;
            const shouldAutoShow = Boolean(todaySession && !todaySession.briefingAcknowledged);
            if (!shouldAutoShow && !manualBriefingOpen) return null;

            const sessionToShow = todaySession ?? buildBaselinePreviewSession(persisted.profile);
            const activeDungeons = persisted.dungeons.filter((d) => !d.isCleared);
            const pinnedGate = activeDungeons.find((d) => d.isPinned) ?? activeDungeons[0] ?? null;
            const bioSchedule = computeBiologicalSchedule(
              persisted.profile.bedtime,
              persisted.profile.sleepHours,
              isExtendedLockoutActive(persisted.penaltyZone),
            );

            const acknowledgeBriefing = (startRecommendedRaid?: number) => {
              setManualBriefingOpen(false);
              setPersisted((prev) => {
                if (!prev.sleepWake.todaySession) return prev;
                const updatedSession = {
                  ...prev.sleepWake.todaySession,
                  briefingAcknowledged: true,
                };
                return {
                  ...prev,
                  sleepWake: {
                    ...prev.sleepWake,
                    todaySession: updatedSession,
                    recentSessions: prev.sleepWake.recentSessions.map((s) =>
                      s.id === updatedSession.id ? updatedSession : s,
                    ),
                  },
                };
              });
              emitFeedback('QUEST', 20);
              if (startRecommendedRaid && pinnedGate) {
                handleStartDeepRaid(startRecommendedRaid, pinnedGate);
              }
            };

            return (
              <SystemAwakeningModal
                session={sessionToShow}
                profile={persisted.profile}
                ibadahToday={ibadahToday}
                prayerTimes={prayerTimes}
                dailyCoreToday={dailyCoreToday}
                pinnedDungeon={pinnedGate}
                morningBootHours={bioSchedule.morningBootHours}
                ibadahEnabled={persisted.settings.ibadahEnabled}
                onAcknowledge={acknowledgeBriefing}
                onAdjustTimes={(sleptTime24, wokeTime24) => {
                  setPersisted((prev) => {
                    const nextSleepWake = adjustSleepWakeSession(
                      prev.sleepWake,
                      prev.profile,
                      sleptTime24,
                      wokeTime24,
                    );
                    const s = nextSleepWake.todaySession;
                    const baseRec = prev.dailyCoreByDate[todayStr] ?? dailyCoreToday;
                    const nextCoreRec = s
                      ? {
                          ...baseRec,
                          r2LoggedSleepHours: s.durationHours,
                          r2Completed:
                            baseRec.r2Completed ||
                            (s.curfewHonored &&
                              s.durationHours >= Math.max(4, prev.profile.sleepHours - 0.5)),
                        }
                      : baseRec;
                    return {
                      ...prev,
                      dailyCoreByDate: {
                        ...prev.dailyCoreByDate,
                        [todayStr]: nextCoreRec,
                      },
                      sleepWake: nextSleepWake,
                    };
                  });
                  emitFeedback('CLICK', 15);
                }}
                onQuickHydrate={(deltaMl) => handleLogHydration(deltaMl)}
                onDismiss={() => acknowledgeBriefing()}
              />
            );
          })()}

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
