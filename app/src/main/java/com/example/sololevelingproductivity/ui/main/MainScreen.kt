package com.example.sololevelingproductivity.ui.main

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation3.runtime.NavKey
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.data.AppDatabase
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.RoomSystemRepository
import com.example.sololevelingproductivity.launcher.InstalledAppsHelper
import com.example.sololevelingproductivity.launcher.SleepWakeEngine
import com.example.sololevelingproductivity.launcher.SystemOsMonitorService
import com.example.sololevelingproductivity.logic.ActivityLevel
import com.example.sololevelingproductivity.logic.AdaptiveCoachEngine
import com.example.sololevelingproductivity.logic.QuestRecurrence
import com.example.sololevelingproductivity.logic.SurvivalOption
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemBg
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.ui.components.QuickCaptureDialog
import com.example.sololevelingproductivity.ui.components.QuickCaptureTab
import com.example.sololevelingproductivity.ui.components.SystemAwakeningDialog
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.screens.OsLauncherScreen
import com.example.sololevelingproductivity.ui.screens.ProjectsScreen
import com.example.sololevelingproductivity.ui.screens.QuestScreen
import com.example.sololevelingproductivity.ui.screens.ShopScreen
import com.example.sololevelingproductivity.ui.screens.StatusScreen
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun MainScreen(
    onItemClick: (NavKey) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current.applicationContext
    val db = remember { AppDatabase.getDatabase(context) }
    val repository = remember { RoomSystemRepository(db) }
    val viewModel: MainScreenViewModel = viewModel { MainScreenViewModel(repository) }
    val coroutineScope = rememberCoroutineScope()

    val state by viewModel.uiState.collectAsState()
    var showCalibrationDialog by remember { mutableStateOf(false) }
    var showManualBriefing by remember { mutableStateOf(false) }
    var quickCaptureTab by remember { mutableStateOf<QuickCaptureTab?>(null) }

    val rescanInstalledApps: () -> Unit = {
        coroutineScope.launch {
            val scanned = withContext(Dispatchers.IO) {
                val existing = repository.getAllManagedAppsDirect().associateBy { it.packageName }
                InstalledAppsHelper.scanInstalledApps(context, existing)
            }
            viewModel.syncInstalledApps(scanned)
        }
    }

    // Scan real installed Android apps once on startup
    LaunchedEffect(Unit) {
        rescanInstalledApps()
    }

    // Keep the Phase 2 System OS Monitor Service in sync with user settings
    LaunchedEffect(state.isLoading, state.osRuntime.osFirewallEnabled, state.osRuntime.autoSleepDetectEnabled) {
        if (!state.isLoading) {
            if (state.osRuntime.osFirewallEnabled || state.osRuntime.autoSleepDetectEnabled) {
                SystemOsMonitorService.start(context)
            } else {
                SystemOsMonitorService.stop(context)
            }
        }
    }

    val warmFilterActive = state.dailyCoreToday?.r1WarmFilterOn == true
    val grayscaleDetoxActive = state.dailyCoreToday?.r3GrayscaleActive == true

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = SystemBg,
        bottomBar = {
            if (!state.isLoading) {
                SystemBottomNavigation(
                    activeTab = state.activeTab,
                    onTabSelected = { viewModel.selectTab(it) }
                )
            }
        }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            if (state.isLoading) {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        CircularProgressIndicator(color = SystemCyan)
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "CONNECTING TO THE SYSTEM...",
                            style = MaterialTheme.typography.bodyMedium,
                            color = SystemCyan
                        )
                    }
                }
            } else {
                Column(modifier = Modifier.fillMaxSize()) {
                    if (grayscaleDetoxActive) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Color(0xFF1F242D))
                                .padding(vertical = 6.dp, horizontal = 12.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = "[R3 NIGHT DETOX ACTIVE] • LOW-STIMULATION MODE ENABLED",
                                style = MaterialTheme.typography.labelSmall,
                                color = TextGray
                            )
                        }
                    }

                    Box(modifier = Modifier.weight(1f)) {
                        when (state.activeTab) {
                            ActiveTab.OS -> {
                                state.stats?.let { stats ->
                                    OsLauncherScreen(
                                        stats = stats,
                                        profile = state.profile,
                                        ibadahToday = state.ibadahToday,
                                        dailyCoreToday = state.dailyCoreToday,
                                        prayerTimes = state.prayerTimesFormatted,
                                        hydrationPlan = state.hydrationPlan,
                                        schedule = state.biologicalSchedule,
                                        perks = state.perks,
                                        managedApps = state.managedApps,
                                        activeSessions = state.activeAppSessions,
                                        sleepToday = state.sleepToday,
                                        osRuntime = state.osRuntime,
                                        adaptiveCoach = state.adaptiveCoach,
                                        coachRecommendation = state.coachRecommendation,
                                        nextProjectStep = state.nextProjectStep,
                                        quests = state.quests,
                                        onTogglePrayer = { viewModel.togglePrayer(it) },
                                        onQuickHydrate = { viewModel.logHydrationWater(it) },
                                        onStartDeepRaidLock = { viewModel.startGlobalDeepRaidLock(it) },
                                        onFinishDeepRaidLock = { viewModel.finishGlobalDeepRaidLock(it) },
                                        onStartIntentionalSession = { app, mins, purpose, onReady ->
                                            viewModel.startIntentionalAppSession(app, mins, purpose, onReady)
                                        },
                                        onUnlockVaultApp = { app, onUnlocked ->
                                            viewModel.unlockVaultAppWithGold(app, onUnlocked)
                                        },
                                        onEndAppSession = { viewModel.endAppSession(it) },
                                        onUpdateAppTier = { pkg, tier -> viewModel.updateManagedAppTier(pkg, tier) },
                                        onRescanInstalledApps = rescanInstalledApps,
                                        onToggleAutoSleep = { viewModel.toggleAutoSleepDetect(it) },
                                        onToggleOsFirewall = { viewModel.toggleOsFirewall(it) },
                                        onToggleShortFormShield = { viewModel.toggleShortFormShield(it) },
                                        onOpenMorningBriefing = { showManualBriefing = true },
                                        onOpenQuickAdd = { quickCaptureTab = it },
                                        onSetEnergyLevel = { viewModel.setEnergyLevel(it) },
                                        onToggleOverwhelmed = { viewModel.toggleOverwhelmedRescue() },
                                        onTogglePlannedLeisure = { viewModel.togglePlannedLeisure() },
                                        onIncrementPrimaryCounter = { viewModel.incrementPrimaryCounter(it) },
                                        onSaveTomorrowFirstStep = { viewModel.saveTomorrowFirstStep(it) },
                                        onToggleNonNegotiable = { viewModel.toggleNonNegotiable(it) },
                                        onQuickAddTask = { title ->
                                            viewModel.addQuest(
                                                name = title,
                                                difficulty = QuestDifficulty.MEDIUM,
                                                isCounter = false,
                                                targetValue = 1,
                                                associatedStat = StatType.INT,
                                                recurrence = QuestRecurrence.ONE_TIME
                                            )
                                        },
                                        onToggleQuest = { viewModel.toggleQuest(it) },
                                        onOpenProjects = { viewModel.selectTab(ActiveTab.PROJECTS) },
                                        modifier = Modifier.padding(16.dp)
                                    )
                                }
                            }

                            ActiveTab.QUESTS -> {
                                QuestScreen(
                                    quests = state.quests,
                                    ibadahToday = state.ibadahToday,
                                    dailyCoreToday = state.dailyCoreToday,
                                    profile = state.profile,
                                    hydrationPlan = state.hydrationPlan,
                                    schedule = state.biologicalSchedule,
                                    penaltyZone = state.penaltyZone,
                                    isPenaltyLockoutActive = state.isPenaltyLockoutActive,
                                    perks = state.perks,
                                    userGold = state.stats?.gold ?: 0,
                                    strStat = state.stats?.str ?: 10,
                                    prayerTimes = state.prayerTimesFormatted,
                                    ibadahDebt = state.stats?.ibadahDebt ?: 0,
                                    onTogglePrayer = { viewModel.togglePrayer(it) },
                                    onFinalizeIbadahToday = { viewModel.finalizeIbadahToday() },
                                    onUpdatePrayerSettings = { label, lat, lng, method ->
                                        viewModel.updatePrayerLocationSettings(label, lat, lng, method)
                                    },
                                    onCompleteQada = { viewModel.completeQada() },
                                    onSetSkyCondition = { viewModel.setSunlightSkyCondition(it) },
                                    onLogSunlightMinutes = { viewModel.logSunlightMinutes(it) },
                                    onLogWaterMl = { viewModel.logHydrationWater(it) },
                                    onToggleSalt = { viewModel.toggleHydrationSalt() },
                                    onLogEarlyCaffeine = { viewModel.logEarlyCaffeineViolation() },
                                    onCompleteCaffeineBuffer = { viewModel.completeCaffeineBuffer() },
                                    onToggleCalisthenicsDayType = { viewModel.toggleCalisthenicsDayType() },
                                    onToggleCalisthenicsSet = { viewModel.toggleCalisthenicsSet(it) },
                                    onAddSteps = { delta, isBreak -> viewModel.addSteps(delta, isBreak) },
                                    onCompleteDeepRaid = { viewModel.completeDeepRaid(it) },
                                    onLogBailout = { min, reason -> viewModel.logDeepRaidBailout(min, reason) },
                                    onCompleteMorningBoot = { viewModel.completeMorningBoot() },
                                    onToggleWarmLight = { viewModel.toggleWarmLightAndCompleteR1() },
                                    onSaveBrainDump = { viewModel.saveBrainDumpAndCompleteR2(it) },
                                    onToggleGrayscale = { viewModel.toggleNightDetoxGrayscale() },
                                    onTogglePcShutdown = { viewModel.toggleNightDetoxPcShutdown() },
                                    onFinalizeDailyCore = { viewModel.finalizeDailyCoreToday() },
                                    onAddSurvivalSquats = { viewModel.addSurvivalSquats(it) },
                                    onCompleteSurvival = { viewModel.completeSurvivalQuest(it) },
                                    onDeployVitShield = { viewModel.deployVitStreakShield() },
                                    onAddQuest = { name, diff, isCounter, target, stat, rec ->
                                        viewModel.addQuest(name, diff, isCounter, target, stat, rec)
                                    },
                                    onUpdateQuest = { q, name, diff, isCounter, target, stat, rec ->
                                        viewModel.updateQuestDetails(q, name, diff, isCounter, target, stat, rec)
                                    },
                                    onDeleteQuest = { viewModel.deleteQuest(it) },
                                    onToggleQuest = { viewModel.toggleQuest(it) },
                                    onIncrementQuest = { quest, valDiff ->
                                        viewModel.incrementQuest(quest, valDiff)
                                    },
                                    modifier = Modifier.padding(16.dp)
                                )
                            }

                            ActiveTab.PROJECTS -> {
                                ProjectsScreen(
                                    projects = state.projects,
                                    milestones = state.projectMilestones,
                                    activeProjectId = state.adaptiveCoach.activeProjectId,
                                    onOpenNewProject = { quickCaptureTab = QuickCaptureTab.PROJECT },
                                    onUpdateProject = { p, title, cat, rank ->
                                        viewModel.updateProject(p, title, cat, rank)
                                    },
                                    onDeleteProject = { viewModel.deleteProject(it) },
                                    onSetActiveMission = { viewModel.setActiveMissionProject(it) },
                                    onAddMilestone = { projId, title -> viewModel.addMilestone(projId, title) },
                                    onUpdateMilestone = { step, title -> viewModel.updateMilestone(step, title) },
                                    onToggleMilestone = { proj, step -> viewModel.toggleMilestone(proj, step) },
                                    onDeleteMilestone = { viewModel.deleteMilestone(it) },
                                    modifier = Modifier.padding(16.dp)
                                )
                            }

                            ActiveTab.STATUS -> {
                                state.stats?.let { stats ->
                                    StatusScreen(
                                        stats = stats,
                                        profile = state.profile,
                                        hydrationPlan = state.hydrationPlan,
                                        schedule = state.biologicalSchedule,
                                        isPenaltyLockoutActive = state.isPenaltyLockoutActive,
                                        biomarkers = state.biomarkers,
                                        rankAssessment = state.rankAssessment,
                                        perks = state.perks,
                                        historyLog = state.historyLog,
                                        systemMode = AdaptiveCoachEngine.parseMode(state.adaptiveCoach.systemMode),
                                        onSetSystemMode = { viewModel.setSystemMode(it) },
                                        onOpenCalibration = { showCalibrationDialog = true },
                                        onSaveBiomarkers = { rhr, vo2, plank, focus ->
                                            viewModel.saveBiomarkers(rhr, vo2, plank, focus)
                                        },
                                        modifier = Modifier.padding(16.dp)
                                    )
                                }
                            }

                            ActiveTab.SHOP -> {
                                ShopScreen(
                                    rewards = state.rewards,
                                    userGold = state.stats?.gold ?: 0,
                                    isGoldFrozen = state.stats?.isGoldFrozen ?: false,
                                    perks = state.perks,
                                    freeDistractionMinutesUsed = state.dailyCoreToday?.freeDistractionMinutesUsed ?: 0,
                                    onAddReward = { name, cost -> viewModel.addReward(name, cost) },
                                    onDeleteReward = { viewModel.deleteReward(it) },
                                    onPurchaseReward = { viewModel.purchaseReward(it) },
                                    onLoadBlueprintPresets = { viewModel.loadBlueprintStorePresets() },
                                    onUseFreeDistractionMinutes = { viewModel.useFreeDistractionMinutes(it) },
                                    modifier = Modifier.padding(16.dp)
                                )
                            }
                        }
                    }
                }
            }

            // R1 Circadian Warm Amber visual tint overlay (non-blocking visual indicator)
            if (warmFilterActive) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Color(0x22FF8F00))
                )
            }

            // System Awakening / Biological Profile Calibration Dialog
            if (!state.isLoading && (!state.profile.onboardingCompleted || showCalibrationDialog)) {
                ProfileCalibrationDialog(
                    currentProfile = state.profile,
                    isFirstAwakening = !state.profile.onboardingCompleted,
                    onDismiss = {
                        if (state.profile.onboardingCompleted) {
                            showCalibrationDialog = false
                        }
                    },
                    onSave = { weight, activity, steps, bedHour, bedMin, sleepHrs ->
                        viewModel.saveHunterProfile(
                            weightKg = weight,
                            activityLevel = activity,
                            startingStepBaseline = steps,
                            bedtimeHour = bedHour,
                            bedtimeMinute = bedMin,
                            sleepDurationHours = sleepHrs
                        )
                        showCalibrationDialog = false
                    }
                )
            }

            // Automatic Morning Awakening Briefing (triggered on first morning unlock or manually from OS Home)
            val autoBriefingReady = !state.isLoading &&
                state.profile.onboardingCompleted &&
                !showCalibrationDialog &&
                state.sleepToday != null &&
                !state.sleepToday!!.briefingAcknowledged
            if (autoBriefingReady || showManualBriefing) {
                val briefingSession = state.sleepToday ?: remember(state.profile) {
                    val wakeTotalMin = (state.profile.bedtimeHour * 60 + state.profile.bedtimeMinute + state.profile.sleepDurationHours * 60) % 1440
                    SleepWakeEngine.buildCalibratedSession(
                        sleptHour = state.profile.bedtimeHour,
                        sleptMinute = state.profile.bedtimeMinute,
                        wokeHour = wakeTotalMin / 60,
                        wokeMinute = wakeTotalMin % 60,
                        profile = state.profile
                    )
                }
                SystemAwakeningDialog(
                    session = briefingSession,
                    profile = state.profile,
                    hydrationPlan = state.hydrationPlan,
                    dailyCoreToday = state.dailyCoreToday,
                    morningBootHours = state.biologicalSchedule.morningBootHours,
                    onAcknowledge = { startRaidMinutes ->
                        viewModel.acknowledgeMorningBriefing()
                        showManualBriefing = false
                        if (startRaidMinutes != null) {
                            viewModel.startGlobalDeepRaidLock(startRaidMinutes)
                        }
                    },
                    onCalibrateTimes = { sH, sM, wH, wM ->
                        viewModel.calibrateSleepSession(sH, sM, wH, wM)
                    },
                    onQuickHydrate = { viewModel.logHydrationWater(it) },
                    onDismiss = {
                        viewModel.acknowledgeMorningBriefing()
                        showManualBriefing = false
                    }
                )
            }

            // Self-Service Quick Capture Dialog (Task / Project / Primary Mission)
            quickCaptureTab?.let { initialTab ->
                QuickCaptureDialog(
                    initialTab = initialTab,
                    coach = state.adaptiveCoach,
                    projects = state.projects,
                    onDismiss = { quickCaptureTab = null },
                    onCreateTask = { title, diff, isCounter, target, stat, rec, projId ->
                        viewModel.addQuest(title, diff, isCounter, target, stat, rec, projId)
                    },
                    onCreateProject = { title, cat, rank, steps, setAsMission ->
                        viewModel.createProject(title, cat, rank, steps, setAsMission)
                    },
                    onSaveMission = { title, counterLabel, counterTarget, wake, cutoff, job, hours ->
                        viewModel.updatePrimaryMission(
                            missionTitle = title,
                            counterLabel = counterLabel,
                            counterTarget = counterTarget,
                            wakeTargetLabel = wake,
                            cutoffTargetLabel = cutoff,
                            jobTitle = job,
                            jobWindowLabel = hours
                        )
                    }
                )
            }

            // Notification Dialog overlays
            state.notification?.let { notif ->
                when (notif) {
                    is SystemNotification.LevelUp -> {
                        LevelUpOverlay(
                            oldLevel = notif.oldLevel,
                            newLevel = notif.newLevel,
                            rank = notif.rank,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.QuestCompleted -> {
                        QuestCompletedOverlay(
                            questName = notif.questName,
                            xp = notif.xp,
                            gold = notif.gold,
                            stat = notif.statType.name,
                            increase = notif.statIncrease,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.RewardPurchased -> {
                        RewardPurchasedOverlay(
                            rewardName = notif.rewardName,
                            cost = notif.cost,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.IbadahEvaluated -> {
                        SimpleSystemAlertOverlay(
                            title = if (notif.missedCount == 0) "IBADAH CLEARED" else "IBADAH DEBT ACCRUED",
                            body = if (notif.missedCount == 0) {
                                "5/5 daily prayers completed cleanly. Zero debt accrued."
                            } else {
                                "${notif.missedCount} prayer(s) missed. Total Ibadah Debt: ${notif.totalDebt}. Gold Store frozen until Qada is completed."
                            },
                            accent = if (notif.missedCount == 0) SystemGreen else SystemRed,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.PenaltyTriggered -> {
                        SimpleSystemAlertOverlay(
                            title = "PENALTY ZONE ACTIVATED",
                            body = "${notif.failedCount} Layer 1 quest(s) missed.\nSanctions applied: -${notif.goldDeducted} G, -${notif.senDecayed} SEN, and 3-Hour Extended Morning Boot.\nComplete the Survival Quest before 12:00 PM.",
                            accent = SystemRed,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.SurvivalCleared -> {
                        val optionText = if (notif.option == SurvivalOption.SQUATS) {
                            "Bodyweight Squats"
                        } else {
                            "15-Min Deep Breathing"
                        }
                        SimpleSystemAlertOverlay(
                            title = "SURVIVAL QUEST CLEARED",
                            body = "$optionText completed.\nWiped +${notif.goldRestored} G debt, restored +${notif.senRestored} SEN, and lifted the 3-hour lockout.",
                            accent = SystemGreen,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.VitShieldDeployed -> {
                        SimpleSystemAlertOverlay(
                            title = "VIT STREAK SHIELD DEPLOYED",
                            body = "Streak Protection Shield absorbed the Penalty Zone.\nRefunded +${notif.goldRefunded} G, restored +${notif.senRestored} SEN.\nRemaining Shields: ${notif.remainingShields}",
                            accent = SystemCyan,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ProfileCalibrationDialog(
    currentProfile: HunterProfileEntity,
    isFirstAwakening: Boolean,
    onDismiss: () -> Unit,
    onSave: (Double, String, Int, Int, Int, Int) -> Unit
) {
    var weightText by remember { mutableStateOf(currentProfile.weightKg.toString()) }
    var activity by remember { mutableStateOf(currentProfile.activityLevel) }
    var stepBaselineText by remember { mutableStateOf(currentProfile.startingStepBaseline.toString()) }
    var bedHourText by remember { mutableStateOf(currentProfile.bedtimeHour.toString()) }
    var sleepHoursText by remember { mutableStateOf(currentProfile.sleepDurationHours.toString()) }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = SystemCyan,
        unfocusedBorderColor = BorderGray,
        focusedLabelColor = SystemCyan,
        unfocusedLabelColor = TextGray,
        focusedTextColor = TextWhite,
        unfocusedTextColor = TextWhite
    )

    SystemDialog(
        onDismissRequest = onDismiss,
        title = if (isFirstAwakening) "SYSTEM AWAKENING" else "BIOLOGICAL CALIBRATION"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (isFirstAwakening) {
                Text(
                    text = "Calibrate your biological baseline (Blueprint defaults pre-filled: 70 kg, 11:00 PM bedtime, 5h sleep → 04:00 AM wake).",
                    style = MaterialTheme.typography.bodySmall,
                    color = SystemCyan
                )
            }
            OutlinedTextField(
                value = weightText,
                onValueChange = { weightText = it },
                label = { Text("Weight (kg) — Hydration = kg × 35 ml") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            Text("ACTIVITY LEVEL:", style = MaterialTheme.typography.labelLarge, color = SystemCyan)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                ActivityLevel.entries.forEach { level ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(
                            selected = activity == level.name,
                            onClick = {
                                activity = level.name
                                stepBaselineText = level.defaultSteps.toString()
                            },
                            colors = RadioButtonDefaults.colors(selectedColor = SystemCyan, unselectedColor = TextGray)
                        )
                        Text(
                            text = level.label,
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite,
                            modifier = Modifier.clickable {
                                activity = level.name
                                stepBaselineText = level.defaultSteps.toString()
                            }
                        )
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = bedHourText,
                    onValueChange = { bedHourText = it.filter(Char::isDigit) },
                    label = { Text("Bedtime Hour (0-23)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = fieldColors,
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = sleepHoursText,
                    onValueChange = { sleepHoursText = it.filter(Char::isDigit) },
                    label = { Text("Sleep Hours") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    colors = fieldColors,
                    modifier = Modifier.weight(1f)
                )
            }
            OutlinedTextField(
                value = stepBaselineText,
                onValueChange = { stepBaselineText = it.filter(Char::isDigit) },
                label = { Text("Starting Step Baseline (5000–8000)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                if (!isFirstAwakening) {
                    SystemButton(text = "CANCEL", onClick = onDismiss, glowColor = SystemRed)
                    Spacer(modifier = Modifier.width(8.dp))
                }
                SystemButton(
                    text = if (isFirstAwakening) "ACCEPT AWAKENING" else "SAVE",
                    onClick = {
                        val w = weightText.toDoubleOrNull() ?: currentProfile.weightKg
                        val s = stepBaselineText.toIntOrNull() ?: currentProfile.startingStepBaseline
                        val bh = bedHourText.toIntOrNull() ?: currentProfile.bedtimeHour
                        val sh = sleepHoursText.toIntOrNull() ?: currentProfile.sleepDurationHours
                        onSave(w, activity, s, bh, currentProfile.bedtimeMinute, sh)
                    },
                    glowColor = SystemCyan
                )
            }
        }
    }
}

@Composable
private fun SimpleSystemAlertOverlay(
    title: String,
    body: String,
    accent: Color,
    onDismiss: () -> Unit
) {
    SystemDialog(onDismissRequest = onDismiss, title = title) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = body,
                style = MaterialTheme.typography.bodyLarge,
                color = accent,
                textAlign = TextAlign.Center
            )
            SystemButton(
                text = "CONFIRM",
                onClick = onDismiss,
                glowColor = accent,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
fun SystemBottomNavigation(
    activeTab: ActiveTab,
    onTabSelected: (ActiveTab) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF0C101A))
            .border(width = 0.5.dp, color = BorderGray)
            .padding(vertical = 10.dp, horizontal = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        ActiveTab.entries.forEach { tab ->
            val isSelected = activeTab == tab
            val accent = if (tab == ActiveTab.SHOP) SystemGold else SystemCyan
            Box(
                modifier = Modifier
                    .weight(1f)
                    .background(
                        color = if (isSelected) Color(0xFF13223A) else Color(0xFF0F1626),
                        shape = RoundedCornerShape(8.dp)
                    )
                    .border(
                        width = if (isSelected) 1.dp else 0.5.dp,
                        color = if (isSelected) accent else BorderGray,
                        shape = RoundedCornerShape(8.dp)
                    )
                    .clickable { onTabSelected(tab) }
                    .padding(vertical = 11.dp, horizontal = 2.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = tab.label,
                    style = MaterialTheme.typography.labelSmall,
                    color = if (isSelected) accent else TextGray,
                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
fun LevelUpOverlay(
    oldLevel: Int,
    newLevel: Int,
    rank: String,
    onDismiss: () -> Unit
) {
    SystemDialog(
        onDismissRequest = onDismiss,
        title = "LEVEL UP"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "★ CONGRATULATIONS ★\n\nTHE SYSTEM HAS DETECTED A LEVEL RISE.",
                style = MaterialTheme.typography.bodyLarge,
                color = SystemGold,
                textAlign = TextAlign.Center
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Lvl $oldLevel",
                    style = MaterialTheme.typography.displayLarge.copy(fontSize = 24.sp),
                    color = TextGray
                )
                Text(
                    text = " ➔ ",
                    style = MaterialTheme.typography.displayLarge.copy(fontSize = 24.sp),
                    color = SystemGold
                )
                Text(
                    text = "Lvl $newLevel",
                    style = MaterialTheme.typography.displayLarge.copy(fontSize = 36.sp),
                    color = SystemGold,
                    fontWeight = FontWeight.Bold
                )
            }

            Box(
                modifier = Modifier
                    .background(Color(0xFF1B2A1E), RoundedCornerShape(8.dp))
                    .border(1.dp, SystemGreen, RoundedCornerShape(8.dp))
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    text = "CURRENT HUNTER RANK: $rank",
                    style = MaterialTheme.typography.titleLarge,
                    color = SystemGreen
                )
            }

            Text(
                text = "[ ALL REAL-LIFE ATTRIBUTES HAVE INCREASED BY +1 ]",
                style = MaterialTheme.typography.bodyMedium,
                color = SystemCyan
            )

            SystemButton(
                text = "CONFIRM",
                onClick = onDismiss,
                glowColor = SystemGold,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
fun QuestCompletedOverlay(
    questName: String,
    xp: Int,
    gold: Int,
    stat: String,
    increase: Int,
    onDismiss: () -> Unit
) {
    SystemDialog(
        onDismissRequest = onDismiss,
        title = "QUEST COMPLETED"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "OBJECTIVE CLEARED:\n\"$questName\"",
                style = MaterialTheme.typography.titleLarge,
                color = SystemGreen,
                textAlign = TextAlign.Center
            )

            SystemDivider(glowColor = SystemGreen)

            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalAlignment = Alignment.Start
            ) {
                Text(
                    text = "REWARDS RECEIVED:",
                    style = MaterialTheme.typography.labelLarge,
                    color = SystemCyan
                )
                Text(
                    text = " ➔ EXP: +$xp XP",
                    style = MaterialTheme.typography.bodyLarge,
                    color = TextWhite
                )
                Text(
                    text = " ➔ GOLD: +$gold G",
                    style = MaterialTheme.typography.bodyLarge,
                    color = SystemGold
                )
                Text(
                    text = " ➔ STAT INCREASE: +$increase $stat",
                    style = MaterialTheme.typography.bodyLarge,
                    color = SystemGreen
                )
            }

            SystemButton(
                text = "COLLECT REWARDS",
                onClick = onDismiss,
                glowColor = SystemGreen,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
fun RewardPurchasedOverlay(
    rewardName: String,
    cost: Int,
    onDismiss: () -> Unit
) {
    SystemDialog(
        onDismissRequest = onDismiss,
        title = "INVENTORY RECEIVED"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "PURCHASE SUCCESSFUL\n\nYOU HAVE REDEEMED:\n\"$rewardName\"",
                style = MaterialTheme.typography.bodyLarge,
                color = TextWhite,
                textAlign = TextAlign.Center
            )

            Box(
                modifier = Modifier
                    .background(Color(0xFF2C2413), RoundedCornerShape(8.dp))
                    .border(1.dp, SystemGold, RoundedCornerShape(8.dp))
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    text = "GOLD DEDUCTED: -$cost G",
                    style = MaterialTheme.typography.titleLarge,
                    color = SystemGold
                )
            }

            SystemButton(
                text = "OK",
                onClick = onDismiss,
                glowColor = SystemGold,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
