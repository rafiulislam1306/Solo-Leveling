package com.example.sololevelingproductivity.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.style.TextDecoration
import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.ActiveAppSessionEntity
import com.example.sololevelingproductivity.data.AdaptiveCoachEntity
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.DailyCoreEntity
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.IbadahEntity
import com.example.sololevelingproductivity.data.ManagedAppEntity
import com.example.sololevelingproductivity.data.OsRuntimeStateEntity
import com.example.sololevelingproductivity.data.QuestEntity
import com.example.sololevelingproductivity.data.SleepSessionEntity
import com.example.sololevelingproductivity.launcher.AppAccessStatus
import com.example.sololevelingproductivity.launcher.AppFirewallContext
import com.example.sololevelingproductivity.launcher.AppFirewallEngine
import com.example.sololevelingproductivity.launcher.AppTier
import com.example.sololevelingproductivity.launcher.DailyScreenTimeSummary
import com.example.sololevelingproductivity.launcher.InstalledAppsHelper
import com.example.sololevelingproductivity.launcher.ScreenTimeUsageHelper
import com.example.sololevelingproductivity.launcher.SleepWakeEngine
import com.example.sololevelingproductivity.launcher.SystemOsMonitorService
import com.example.sololevelingproductivity.logic.ActiveStatPerks
import com.example.sololevelingproductivity.logic.AdaptiveCoachEngine
import com.example.sololevelingproductivity.logic.BiologicalSchedule
import com.example.sololevelingproductivity.logic.CoachRecommendation
import com.example.sololevelingproductivity.logic.EnergyLevel
import com.example.sololevelingproductivity.logic.HydrationPlan
import com.example.sololevelingproductivity.logic.RankAndPerksEngine
import com.example.sololevelingproductivity.logic.SystemMode
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.ui.components.QuickCaptureTab
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun OsLauncherScreen(
    stats: CharacterStatsEntity,
    profile: HunterProfileEntity,
    ibadahToday: IbadahEntity?,
    dailyCoreToday: DailyCoreEntity?,
    prayerTimes: Map<String, String>,
    hydrationPlan: HydrationPlan,
    schedule: BiologicalSchedule,
    perks: ActiveStatPerks,
    managedApps: List<ManagedAppEntity>,
    activeSessions: List<ActiveAppSessionEntity>,
    sleepToday: SleepSessionEntity?,
    osRuntime: OsRuntimeStateEntity,
    adaptiveCoach: AdaptiveCoachEntity,
    coachRecommendation: CoachRecommendation,
    nextProjectStep: String?,
    quests: List<QuestEntity>,
    onTogglePrayer: (String) -> Unit,
    onQuickHydrate: (Int) -> Unit,
    onStartDeepRaidLock: (Int) -> Unit,
    onFinishDeepRaidLock: (Boolean) -> Unit,
    onStartIntentionalSession: (ManagedAppEntity, Int, String, () -> Unit) -> Unit,
    onUnlockVaultApp: (ManagedAppEntity, () -> Unit) -> Unit,
    onEndAppSession: (String) -> Unit,
    onUpdateAppTier: (String, AppTier) -> Unit,
    onRescanInstalledApps: () -> Unit,
    onToggleAutoSleep: (Boolean) -> Unit,
    onToggleOsFirewall: (Boolean) -> Unit,
    onToggleShortFormShield: (Boolean) -> Unit,
    onOpenMorningBriefing: () -> Unit,
    onOpenQuickAdd: (QuickCaptureTab) -> Unit,
    onSetEnergyLevel: (EnergyLevel) -> Unit,
    onToggleOverwhelmed: () -> Unit,
    onTogglePlannedLeisure: () -> Unit,
    onIncrementPrimaryCounter: (Int) -> Unit,
    onSaveTomorrowFirstStep: (String) -> Unit,
    onToggleNonNegotiable: (String) -> Unit,
    onQuickAddTask: (String) -> Unit,
    onToggleQuest: (QuestEntity) -> Unit,
    onOpenProjects: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var nowMs by remember { mutableLongStateOf(System.currentTimeMillis()) }
    var showVaultApps by remember { mutableStateOf(false) }
    var showTierManager by remember { mutableStateOf(false) }
    var showOsSetup by remember { mutableStateOf(false) }
    var selectedRaidMinutes by remember { mutableIntStateOf(25) }
    var quickTaskText by remember { mutableStateOf("") }
    var editingStep by remember { mutableStateOf(false) }
    var stepDraft by remember(adaptiveCoach.tomorrowFirstStep) {
        mutableStateOf(adaptiveCoach.tomorrowFirstStep)
    }
    var screenTimeSummary by remember { mutableStateOf(DailyScreenTimeSummary()) }

    // Interactive Launcher Dialog States
    var intentionalTarget by remember { mutableStateOf<ManagedAppEntity?>(null) }
    var purposeText by remember { mutableStateOf("") }
    var purposeMinutes by remember { mutableIntStateOf(15) }
    var vaultGateTarget by remember { mutableStateOf<Pair<ManagedAppEntity, Pair<String, Boolean>>?>(null) }

    // Live OS Permission Checks & UsageStatsManager Telemetry (re-evaluated on tick)
    var isDefaultHome by remember { mutableStateOf(InstalledAppsHelper.isDefaultLauncher(context)) }
    var hasAccessibilityAccess by remember {
        mutableStateOf(InstalledAppsHelper.hasAccessibilityServiceEnabled(context))
    }
    var hasUsageAccess by remember { mutableStateOf(InstalledAppsHelper.hasUsageStatsPermission(context)) }
    var hasOverlayAccess by remember { mutableStateOf(InstalledAppsHelper.hasOverlayPermission(context)) }

    LaunchedEffect(managedApps.size) {
        while (true) {
            val currentNow = System.currentTimeMillis()
            nowMs = currentNow
            isDefaultHome = InstalledAppsHelper.isDefaultLauncher(context)
            hasAccessibilityAccess = InstalledAppsHelper.hasAccessibilityServiceEnabled(context)
            hasUsageAccess = InstalledAppsHelper.hasUsageStatsPermission(context)
            hasOverlayAccess = InstalledAppsHelper.hasOverlayPermission(context)
            screenTimeSummary = withContext(Dispatchers.IO) {
                ScreenTimeUsageHelper.queryTodaySummary(context, managedApps, currentNow)
            }
            delay(5000L)
        }
    }

    val clockLabel = remember(nowMs) {
        SimpleDateFormat("hh:mm a", Locale.US).format(Date(nowMs))
    }
    val dateLabel = remember(nowMs) {
        SimpleDateFormat("EEEE, MMM d", Locale.US).format(Date(nowMs))
    }

    val rank = SystemConfig.getHunterRank(stats.level)
    val inGoldDebt = stats.gold < 0
    val liveSessions = remember(activeSessions, nowMs) {
        activeSessions.filter { it.expiresAtMs > nowMs }
    }

    val isDeepRaidActive = osRuntime.deepRaidStartedAtMs > 0L &&
        nowMs < osRuntime.deepRaidStartedAtMs + osRuntime.deepRaidDurationMinutes * 60_000L
    val deepRaidRemainingMin = if (isDeepRaidActive) {
        (((osRuntime.deepRaidStartedAtMs + osRuntime.deepRaidDurationMinutes * 60_000L) - nowMs) / 60_000L)
            .toInt()
            .coerceAtLeast(1)
    } else 0

    val wakeAnchors = remember(sleepToday, profile, schedule.morningBootHours) {
        SleepWakeEngine.computeLiveWakeAnchors(sleepToday, profile, schedule.morningBootHours)
    }
    val morningBootActive = SleepWakeEngine.isMorningBootActiveNow(
        todaySession = sleepToday,
        profile = profile,
        morningBootHours = schedule.morningBootHours,
        f2Completed = dailyCoreToday?.f2Completed == true,
        nowMs = nowMs
    )
    val curfewActive = SleepWakeEngine.isCurfewActiveNow(profile, nowMs)

    val essentialApps = remember(managedApps) {
        managedApps.filter { AppFirewallEngine.parseTier(it.tier) == AppTier.ESSENTIAL }
    }
    val intentionalApps = remember(managedApps) {
        managedApps.filter { AppFirewallEngine.parseTier(it.tier) == AppTier.INTENTIONAL }
    }
    val vaultApps = remember(managedApps) {
        managedApps.filter { AppFirewallEngine.parseTier(it.tier) == AppTier.VAULT }
    }

    val nextPrayerPair = remember(prayerTimes, ibadahToday) {
        val ordered = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
        val doneMap = mapOf(
            "Fajr" to (ibadahToday?.fajrCompleted == true),
            "Dhuhr" to (ibadahToday?.dhuhrCompleted == true),
            "Asr" to (ibadahToday?.asrCompleted == true),
            "Maghrib" to (ibadahToday?.maghribCompleted == true),
            "Isha" to (ibadahToday?.ishaCompleted == true)
        )
        val next = ordered.firstOrNull { doneMap[it] != true } ?: "Fajr"
        next to (prayerTimes[next] ?: "--:--")
    }

    val allPermissionsReady = isDefaultHome && hasAccessibilityAccess && hasUsageAccess && hasOverlayAccess
    val currentEnergy = AdaptiveCoachEngine.parseEnergy(adaptiveCoach.energyLevel)
    val currentMode = AdaptiveCoachEngine.parseMode(adaptiveCoach.systemMode)

    val handleAppTap = { app: ManagedAppEntity ->
        val decision = AppFirewallEngine.evaluateAccess(
            app = app,
            ctx = AppFirewallContext(
                activeSessions = liveSessions,
                isDeepRaidActive = isDeepRaidActive,
                isMorningBootActive = morningBootActive,
                isCurfewActive = curfewActive,
                isGoldFrozen = stats.isGoldFrozen,
                inGoldDebt = inGoldDebt,
                nowMs = nowMs
            )
        )
        when (decision.status) {
            AppAccessStatus.OPEN, AppAccessStatus.PASS_ACTIVE -> {
                InstalledAppsHelper.launchApp(context, app.packageName)
            }
            AppAccessStatus.NEEDS_PURPOSE -> {
                intentionalTarget = app
                purposeText = ""
                purposeMinutes = 15
            }
            AppAccessStatus.LOCKED_VAULT, AppAccessStatus.HARD_BLOCKED -> {
                vaultGateTarget = app to (decision.reason to (decision.status == AppAccessStatus.HARD_BLOCKED))
            }
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 1. Minimalist System OS Clock, Ibadah & Automatic Sleep/Wake Hero Card
        SystemCard(glowColor = SystemCyan, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Column {
                    Text(
                        text = "HUNTER'S SYSTEM OS · ${dateLabel.uppercase(Locale.US)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemCyan,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = clockLabel,
                        style = MaterialTheme.typography.displayLarge.copy(fontSize = 36.sp),
                        color = TextWhite,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "$rank · Lv.${stats.level} · ${stats.gold} G",
                        style = MaterialTheme.typography.bodySmall,
                        color = if (inGoldDebt) SystemRed else SystemGold
                    )
                }

                SystemButton(
                    text = if (allPermissionsReady) "OS GUARD ✓" else "OS SETUP !",
                    onClick = { showOsSetup = !showOsSetup },
                    glowColor = if (allPermissionsReady) SystemGreen else SystemGold
                )
            }

            Spacer(modifier = Modifier.height(10.dp))
            SystemDivider(glowColor = SystemCyan)
            Spacer(modifier = Modifier.height(10.dp))

            // Layer 0 Next Prayer Anchor
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Next Prayer: ${nextPrayerPair.first} (${nextPrayerPair.second})",
                        style = MaterialTheme.typography.bodyMedium,
                        color = SystemGold,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = if (stats.ibadahDebt > 0) {
                            "${stats.ibadahDebt} Qada pending · Vault Frozen"
                        } else {
                            "Layer 0 Ibadah Active"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = if (stats.ibadahDebt > 0) SystemRed else TextGray
                    )
                }
                SystemButton(
                    text = "LOG ${nextPrayerPair.first.uppercase(Locale.US)}",
                    onClick = { onTogglePrayer(nextPrayerPair.first) },
                    glowColor = SystemGold
                )
            }

            Spacer(modifier = Modifier.height(10.dp))
            SystemDivider(glowColor = BorderGray)
            Spacer(modifier = Modifier.height(10.dp))

            // Automatic Lockscreen Sleep & Wake Strip
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    if (sleepToday != null) {
                        Text(
                            text = "Slept ${SleepWakeEngine.formatTime12h(sleepToday.sleptAtMs)} → Woke ${SleepWakeEngine.formatTime12h(sleepToday.wokeAtMs)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = "${sleepToday.durationHours}h rest · ${sleepToday.quality} · Boot ends ${wakeAnchors.morningBootEndLabel}",
                            style = MaterialTheme.typography.labelSmall,
                            color = SystemCyan
                        )
                    } else {
                        Text(
                            text = if (osRuntime.autoSleepDetectEnabled) {
                                "Lockscreen Sleep Auto-Detect Armed"
                            } else {
                                "Sleep Auto-Detect Paused"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(
                            text = "Wakes automatically on first unlock · Caffeine ${wakeAnchors.caffeineUnlockLabel}",
                            style = MaterialTheme.typography.labelSmall,
                            color = TextGray
                        )
                    }
                }
                SystemButton(
                    text = "BRIEFING",
                    onClick = onOpenMorningBriefing,
                    glowColor = SystemCyan
                )
            }
        }

        // 1B. Self-Service Quick Add Bar (Zero AI Studio Needed)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            SystemButton(
                text = "+ QUICK ADD TASK / PROJECT",
                onClick = { onOpenQuickAdd(QuickCaptureTab.TASK) },
                glowColor = SystemCyan,
                modifier = Modifier.weight(1.4f)
            )
            SystemButton(
                text = "EDIT MISSION",
                onClick = { onOpenQuickAdd(QuickCaptureTab.MISSION) },
                glowColor = SystemGold,
                modifier = Modifier.weight(0.9f)
            )
        }

        // 1C. Adaptive Coach Command Card (Primary Mission + Energy + 2-Min Start + Non-Negotiables)
        val coachAccent = when {
            adaptiveCoach.overwhelmedModeActive -> SystemGold
            currentMode == SystemMode.ADAPTIVE_COACH -> SystemGreen
            else -> SystemRed
        }
        SystemCard(glowColor = coachAccent, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "${currentMode.label.uppercase(Locale.US)} · ${coachRecommendation.headline}",
                        style = MaterialTheme.typography.labelSmall,
                        color = coachAccent,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(3.dp))
                    Text(
                        text = adaptiveCoach.primaryMissionTitle,
                        style = MaterialTheme.typography.titleLarge,
                        color = TextWhite,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Wake ${adaptiveCoach.wakeTargetLabel} · Shift ${adaptiveCoach.jobWindowLabel} · Cutoff ${adaptiveCoach.cutoffTargetLabel}",
                        style = MaterialTheme.typography.labelSmall,
                        color = TextGray
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = coachRecommendation.nextAction,
                style = MaterialTheme.typography.bodySmall,
                color = TextWhite
            )

            Spacer(modifier = Modifier.height(10.dp))

            // Primary Daily Counter (e.g., Outreach Sent 0 / 5)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF0A111A), RoundedCornerShape(8.dp))
                    .border(0.5.dp, SystemGold.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = adaptiveCoach.primaryCounterLabel.uppercase(Locale.US),
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemGold
                    )
                    Text(
                        text = "${adaptiveCoach.primaryCounterToday} / ${adaptiveCoach.primaryCounterTarget} today",
                        style = MaterialTheme.typography.titleMedium,
                        color = TextWhite,
                        fontWeight = FontWeight.Bold
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = "-1",
                        onClick = { onIncrementPrimaryCounter(-1) },
                        glowColor = BorderGray
                    )
                    SystemButton(
                        text = "+1",
                        onClick = { onIncrementPrimaryCounter(1) },
                        glowColor = SystemGold
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            // Energy Check-In Row
            Text(
                text = "ENERGY CHECK-IN:",
                style = MaterialTheme.typography.labelSmall,
                color = TextGray
            )
            Spacer(modifier = Modifier.height(4.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                EnergyLevel.entries.forEach { level ->
                    val selected = currentEnergy == level && !adaptiveCoach.overwhelmedModeActive
                    SystemButton(
                        text = "${level.label.uppercase(Locale.US)} (${level.recommendedMinutes}M)",
                        onClick = { onSetEnergyLevel(level) },
                        glowColor = if (selected) SystemCyan else BorderGray,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // 2-Min Quick Start & Overwhelmed Rescue Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                SystemButton(
                    text = "2-MIN QUICK START",
                    onClick = {
                        SystemOsMonitorService.start(context)
                        onStartDeepRaidLock(5)
                    },
                    enabled = !isDeepRaidActive,
                    glowColor = SystemGreen,
                    modifier = Modifier.weight(1.1f)
                )
                SystemButton(
                    text = if (adaptiveCoach.overwhelmedModeActive) "EXIT RESCUE" else "OVERWHELMED?",
                    onClick = onToggleOverwhelmed,
                    glowColor = if (adaptiveCoach.overwhelmedModeActive) SystemGold else BorderGray,
                    modifier = Modifier.weight(0.9f)
                )
            }

            Spacer(modifier = Modifier.height(10.dp))
            SystemDivider(glowColor = BorderGray)
            Spacer(modifier = Modifier.height(8.dp))

            // Tomorrow's First 6 AM Step (2-Minute Night Plan)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "FIRST ${adaptiveCoach.wakeTargetLabel} STEP:",
                    style = MaterialTheme.typography.labelSmall,
                    color = SystemCyan,
                    fontWeight = FontWeight.Bold
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (!nextProjectStep.isNullOrBlank()) {
                        Text(
                            text = "USE PROJECT STEP",
                            style = MaterialTheme.typography.labelSmall,
                            color = SystemGold,
                            modifier = Modifier.clickable { onSaveTomorrowFirstStep(nextProjectStep) }
                        )
                    }
                    Text(
                        text = if (editingStep) "CANCEL" else "EDIT",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemCyan,
                        modifier = Modifier.clickable { editingStep = !editingStep }
                    )
                }
            }
            if (editingStep) {
                Spacer(modifier = Modifier.height(6.dp))
                OutlinedTextField(
                    value = stepDraft,
                    onValueChange = { stepDraft = it },
                    label = { Text("Exact first morning step") },
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = SystemCyan,
                        unfocusedBorderColor = BorderGray,
                        focusedLabelColor = SystemCyan,
                        unfocusedLabelColor = TextGray,
                        focusedTextColor = TextWhite,
                        unfocusedTextColor = TextWhite
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Spacer(modifier = Modifier.height(6.dp))
                SystemButton(
                    text = "LOCK FIRST STEP",
                    enabled = stepDraft.isNotBlank(),
                    onClick = {
                        onSaveTomorrowFirstStep(stepDraft.trim())
                        editingStep = false
                    },
                    glowColor = SystemCyan,
                    modifier = Modifier.fillMaxWidth()
                )
            } else {
                Spacer(modifier = Modifier.height(3.dp))
                Text(
                    text = adaptiveCoach.tomorrowFirstStep,
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
            }

            Spacer(modifier = Modifier.height(10.dp))

            // 3 Daily Non-Negotiables + Guilt-Free Planned Leisure
            Text(
                text = "DAILY NON-NEGOTIABLES (3 TAPS):",
                style = MaterialTheme.typography.labelSmall,
                color = TextGray
            )
            Spacer(modifier = Modifier.height(4.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                SystemButton(
                    text = if (adaptiveCoach.nonNegWakeDone) "WAKE ✓" else "WAKE",
                    onClick = { onToggleNonNegotiable("WAKE") },
                    glowColor = if (adaptiveCoach.nonNegWakeDone) SystemGreen else BorderGray,
                    modifier = Modifier.weight(1f)
                )
                SystemButton(
                    text = if (adaptiveCoach.nonNegCutoffDone) "CUTOFF ✓" else "CUTOFF",
                    onClick = { onToggleNonNegotiable("CUTOFF") },
                    glowColor = if (adaptiveCoach.nonNegCutoffDone) SystemGreen else BorderGray,
                    modifier = Modifier.weight(1f)
                )
                SystemButton(
                    text = if (adaptiveCoach.nonNegFocusDone) "FOCUS ✓" else "FOCUS",
                    onClick = { onToggleNonNegotiable("FOCUS") },
                    glowColor = if (adaptiveCoach.nonNegFocusDone) SystemGreen else BorderGray,
                    modifier = Modifier.weight(1f)
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                SystemButton(
                    text = if (adaptiveCoach.plannedLeisureActive) "PLANNED LEISURE: ON" else "PLANNED LEISURE",
                    onClick = onTogglePlannedLeisure,
                    glowColor = if (adaptiveCoach.plannedLeisureActive) SystemGold else BorderGray,
                    modifier = Modifier.weight(1f)
                )
                SystemButton(
                    text = "PROJECTS",
                    onClick = onOpenProjects,
                    glowColor = SystemCyan,
                    modifier = Modifier.weight(0.75f)
                )
            }
        }

        // 1D. Today's Tasks Quick Card (Self-Service Capture + Tap to Complete / Undo)
        SystemCard(glowColor = SystemCyan, modifier = Modifier.fillMaxWidth()) {
            Text(
                text = "TODAY'S TASKS (${quests.count { it.isCompleted }} / ${quests.size})",
                style = MaterialTheme.typography.labelLarge,
                color = SystemCyan,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = quickTaskText,
                    onValueChange = { quickTaskText = it },
                    label = { Text("Quick add a task for today...") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = SystemCyan,
                        unfocusedBorderColor = BorderGray,
                        focusedLabelColor = SystemCyan,
                        unfocusedLabelColor = TextGray,
                        focusedTextColor = TextWhite,
                        unfocusedTextColor = TextWhite
                    ),
                    modifier = Modifier.weight(1f)
                )
                SystemButton(
                    text = "+ ADD",
                    enabled = quickTaskText.isNotBlank(),
                    onClick = {
                        onQuickAddTask(quickTaskText.trim())
                        quickTaskText = ""
                    },
                    glowColor = SystemCyan
                )
            }
            if (quests.isNotEmpty()) {
                Spacer(modifier = Modifier.height(8.dp))
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    quests.take(5).forEach { q ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Color(0xFF0A111A), RoundedCornerShape(8.dp))
                                .border(
                                    0.5.dp,
                                    if (q.isCompleted) SystemGreen.copy(alpha = 0.5f) else BorderGray,
                                    RoundedCornerShape(8.dp)
                                )
                                .clickable { onToggleQuest(q) }
                                .padding(horizontal = 10.dp, vertical = 9.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = q.name,
                                style = MaterialTheme.typography.bodySmall,
                                color = if (q.isCompleted) TextGray else TextWhite,
                                textDecoration = if (q.isCompleted) TextDecoration.LineThrough else TextDecoration.None,
                                modifier = Modifier.weight(1f)
                            )
                            Text(
                                text = if (q.isCompleted) "UNDO" else "DONE",
                                style = MaterialTheme.typography.labelSmall,
                                color = if (q.isCompleted) TextGray else SystemGreen,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }
        }

        // 1E. Real Android UsageStatsManager Screen Time Card
        SystemCard(
            glowColor = if (screenTimeSummary.vaultMinutes >= 45) SystemRed else SystemCyan,
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "LIVE ANDROID SCREEN TIME (USAGESTATS)",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemCyan,
                        fontWeight = FontWeight.Bold
                    )
                    if (screenTimeSummary.permissionGranted) {
                        Text(
                            text = "Today: ${ScreenTimeUsageHelper.formatDuration(screenTimeSummary.totalMinutes)} · Vault: ${ScreenTimeUsageHelper.formatDuration(screenTimeSummary.vaultMinutes)}",
                            style = MaterialTheme.typography.titleMedium,
                            color = TextWhite,
                            fontWeight = FontWeight.Bold
                        )
                    } else {
                        Text(
                            text = "Grant Usage Access below to track real app screen time.",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextGray
                        )
                    }
                }
            }
            if (screenTimeSummary.permissionGranted && screenTimeSummary.topApps.isNotEmpty()) {
                Spacer(modifier = Modifier.height(8.dp))
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    screenTimeSummary.topApps.take(4).forEach { entry ->
                        val tierColor = when (entry.tier) {
                            AppTier.ESSENTIAL -> SystemGreen
                            AppTier.INTENTIONAL -> SystemCyan
                            AppTier.VAULT -> SystemGold
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = entry.appName,
                                style = MaterialTheme.typography.bodySmall,
                                color = TextWhite
                            )
                            Text(
                                text = "${ScreenTimeUsageHelper.formatDuration(entry.minutes)} · ${entry.tier.name}",
                                style = MaterialTheme.typography.labelSmall,
                                color = tierColor,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }
        }

        // 2. Native Android OS Permissions & Guard Service Setup (auto-shown until granted)
        if (!allPermissionsReady || showOsSetup) {
            SystemCard(
                glowColor = if (allPermissionsReady) SystemGreen else SystemGold,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = "ANDROID NATIVE OS PERMISSIONS (4/4)",
                    style = MaterialTheme.typography.labelLarge,
                    color = if (allPermissionsReady) SystemGreen else SystemGold,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Grant these native Android permissions so Hunter's System runs as your Home Launcher, blocks apps at 0ms + exits Reels/Shorts via AccessibilityService, tracks real screen time via UsageStatsManager, and auto-detects sleep.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextGray
                )
                Spacer(modifier = Modifier.height(10.dp))

                PermissionRow(
                    title = "1. Default Home Launcher",
                    granted = isDefaultHome,
                    actionText = "SET HOME",
                    onClick = { InstalledAppsHelper.openHomeLauncherSettings(context) }
                )
                Spacer(modifier = Modifier.height(6.dp))
                PermissionRow(
                    title = "2. Accessibility (0ms Firewall & Reels Shield)",
                    granted = hasAccessibilityAccess,
                    actionText = "ENABLE",
                    onClick = { InstalledAppsHelper.openAccessibilitySettings(context) }
                )
                Spacer(modifier = Modifier.height(6.dp))
                PermissionRow(
                    title = "3. Usage Access (Screen Time & Fallback Guard)",
                    granted = hasUsageAccess,
                    actionText = "GRANT",
                    onClick = { InstalledAppsHelper.openUsageAccessSettings(context) }
                )
                Spacer(modifier = Modifier.height(6.dp))
                PermissionRow(
                    title = "4. Lock Shield Overlay",
                    granted = hasOverlayAccess,
                    actionText = "GRANT",
                    onClick = { InstalledAppsHelper.openOverlaySettings(context) }
                )

                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    SystemButton(
                        text = if (osRuntime.osFirewallEnabled) "FIREWALL: ON" else "FIREWALL: OFF",
                        onClick = {
                            val next = !osRuntime.osFirewallEnabled
                            onToggleOsFirewall(next)
                            if (next) SystemOsMonitorService.start(context)
                        },
                        glowColor = if (osRuntime.osFirewallEnabled) SystemGreen else BorderGray,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = if (osRuntime.shortFormShieldEnabled) "REELS: BLOCKED" else "REELS: OFF",
                        onClick = { onToggleShortFormShield(!osRuntime.shortFormShieldEnabled) },
                        glowColor = if (osRuntime.shortFormShieldEnabled) SystemGold else BorderGray,
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    SystemButton(
                        text = if (osRuntime.autoSleepDetectEnabled) "SLEEP: AUTO" else "SLEEP: OFF",
                        onClick = { onToggleAutoSleep(!osRuntime.autoSleepDetectEnabled) },
                        glowColor = if (osRuntime.autoSleepDetectEnabled) SystemCyan else BorderGray,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "REFRESH APPS",
                        onClick = {
                            SystemOsMonitorService.start(context)
                            onRescanInstalledApps()
                        },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // 3. Active Mode Banners (Deep Raid Lock, Morning Boot, Night Curfew, Live Passes)
        if (isDeepRaidActive) {
            SystemCard(glowColor = SystemCyan, modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "DEEP RAID FOCUS LOCK ACTIVE · ${deepRaidRemainingMin}M REMAINING",
                    style = MaterialTheme.typography.labelLarge,
                    color = SystemCyan,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Tier 2 & Tier 3 apps are system-blocked until your focus lock completes.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextGray
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SystemButton(
                        text = "COMPLETE RAID",
                        onClick = { onFinishDeepRaidLock(true) },
                        glowColor = SystemGreen,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "BAIL OUT",
                        onClick = { onFinishDeepRaidLock(false) },
                        glowColor = SystemRed,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        } else if (morningBootActive || curfewActive) {
            SystemCard(
                glowColor = if (curfewActive) SystemGold else SystemCyan,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = if (curfewActive) {
                        "NIGHT SHUTDOWN CURFEW ACTIVE · VAULT SEALED"
                    } else {
                        "MORNING BOOT SANCTUARY · SEALED UNTIL ${wakeAnchors.morningBootEndLabel}"
                    },
                    style = MaterialTheme.typography.labelMedium,
                    color = if (curfewActive) SystemGold else SystemCyan,
                    fontWeight = FontWeight.Bold
                )
            }
        }

        liveSessions.forEach { session ->
            val remMin = (((session.expiresAtMs - nowMs) / 60_000L).toInt()).coerceAtLeast(1)
            SystemCard(glowColor = SystemGreen, modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "${session.appName} · ${remMin}m left",
                            style = MaterialTheme.typography.bodyMedium,
                            color = SystemGreen,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = session.purpose,
                            style = MaterialTheme.typography.bodySmall,
                            color = TextGray
                        )
                    }
                    SystemButton(
                        text = "END PASS",
                        onClick = { onEndAppSession(session.id) },
                        glowColor = BorderGray
                    )
                }
            }
        }

        // 4. Quick Command Strip (Hydration + Deep Raid Focus Lock)
        SystemCard(glowColor = SystemCyan, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "QUICK HYDRATION",
                        style = MaterialTheme.typography.labelMedium,
                        color = SystemCyan
                    )
                    Text(
                        text = "${dailyCoreToday?.c2WaterLoggedMl ?: 0} / ${hydrationPlan.totalDailyMl} ml",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextWhite,
                        fontWeight = FontWeight.Bold
                    )
                }
                SystemButton(
                    text = "+250ML",
                    onClick = { onQuickHydrate(250) },
                    glowColor = SystemCyan
                )
            }

            Spacer(modifier = Modifier.height(10.dp))
            SystemDivider(glowColor = BorderGray)
            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = "DEEP RAID FOCUS LOCK (SYSTEM-WIDE BLOCK)",
                style = MaterialTheme.typography.labelMedium,
                color = SystemCyan
            )
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf(25, 50, 90).forEach { mins ->
                    SystemButton(
                        text = "${mins}M",
                        onClick = { selectedRaidMinutes = mins },
                        glowColor = if (selectedRaidMinutes == mins) SystemCyan else BorderGray,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(modifier = Modifier.height(8.dp))
            SystemButton(
                text = "ENTER ${selectedRaidMinutes}M DEEP RAID LOCK",
                onClick = {
                    SystemOsMonitorService.start(context)
                    onStartDeepRaidLock(selectedRaidMinutes)
                },
                enabled = !isDeepRaidActive,
                glowColor = SystemCyan,
                modifier = Modifier.fillMaxWidth()
            )
        }

        // 5. Real 3-Tier Distraction-Free Android App Dock
        SystemCard(glowColor = BorderGray, modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "INTENTIONAL APP DOCK",
                        style = MaterialTheme.typography.titleMedium,
                        color = TextWhite,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Zero badges · ${managedApps.size} installed apps classified",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                SystemButton(
                    text = "TIERS",
                    onClick = { showTierManager = true },
                    glowColor = SystemCyan
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Tier 1: Essential Utilities
            Text(
                text = "TIER 1 · ESSENTIAL UTILITIES (1-TAP)",
                style = MaterialTheme.typography.labelMedium,
                color = SystemGreen,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(6.dp))
            if (essentialApps.isEmpty()) {
                Text(
                    text = "Tap TIERS to assign essential phone utilities.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextGray
                )
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    essentialApps.chunked(2).forEach { rowApps ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            rowApps.forEach { app ->
                                AppDockTile(
                                    name = app.appName,
                                    badge = "OPEN",
                                    accent = SystemGreen,
                                    onClick = { handleAppTap(app) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            if (rowApps.size == 1) {
                                Spacer(modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))
            SystemDivider(glowColor = BorderGray)
            Spacer(modifier = Modifier.height(12.dp))

            // Tier 2: Intentional Work & Comms
            Text(
                text = "TIER 2 · INTENTIONAL WORK (2-SEC PURPOSE · 0G)",
                style = MaterialTheme.typography.labelMedium,
                color = SystemCyan,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(6.dp))
            if (intentionalApps.isEmpty()) {
                Text(
                    text = "No Tier 2 apps assigned.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextGray
                )
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    intentionalApps.take(12).forEach { app ->
                        val active = liveSessions.firstOrNull { it.packageName == app.packageName }
                        val label = if (active != null) {
                            "${(((active.expiresAtMs - nowMs) / 60_000L).toInt()).coerceAtLeast(1)}m"
                        } else {
                            "TIMEBOX"
                        }
                        AppDockTile(
                            name = app.appName,
                            badge = label,
                            accent = if (active != null) SystemGreen else SystemCyan,
                            onClick = { handleAppTap(app) },
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))
            SystemDivider(glowColor = BorderGray)
            Spacer(modifier = Modifier.height(12.dp))

            // Tier 3: Dopamine Vault (Hidden by Default)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF1D1709), RoundedCornerShape(8.dp))
                    .border(1.dp, SystemGold.copy(alpha = 0.45f), RoundedCornerShape(8.dp))
                    .clickable { showVaultApps = !showVaultApps }
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "TIER 3 · DOPAMINE VAULT (${vaultApps.size} SEALED)",
                    style = MaterialTheme.typography.labelMedium,
                    color = SystemGold,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = if (showVaultApps) "HIDE" else "INSPECT",
                    style = MaterialTheme.typography.labelSmall,
                    color = TextGray
                )
            }

            if (showVaultApps) {
                Spacer(modifier = Modifier.height(8.dp))
                if (vaultApps.isEmpty()) {
                    Text(
                        text = "No apps locked in Dopamine Vault yet.",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        vaultApps.forEach { app ->
                            val active = liveSessions.firstOrNull {
                                it.packageName == app.packageName ||
                                    it.packageName == AppFirewallEngine.ALL_VAULT_WILDCARD
                            }
                            val discounted = RankAndPerksEngine.calculateDiscountedRewardCost(
                                app.passCostGold,
                                perks.senGoldTaxDiscountPercent
                            )
                            AppDockTile(
                                name = app.appName,
                                badge = if (active != null) "UNLOCKED" else "${discounted}G",
                                accent = if (active != null) SystemGreen else SystemGold,
                                onClick = { handleAppTap(app) },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                }
            }
        }
    }

    // Tier 2 Intentional 2-Second Purpose + Timebox Dialog
    intentionalTarget?.let { targetApp ->
        val fieldColors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = SystemCyan,
            unfocusedBorderColor = BorderGray,
            focusedLabelColor = SystemCyan,
            unfocusedLabelColor = TextGray,
            focusedTextColor = TextWhite,
            unfocusedTextColor = TextWhite
        )
        SystemDialog(
            onDismissRequest = { intentionalTarget = null },
            title = "OPEN ${targetApp.appName.uppercase(Locale.US)}"
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    text = "State your exact purpose & timebox (0 Gold). The firewall automatically re-locks when time expires.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextGray
                )
                OutlinedTextField(
                    value = purposeText,
                    onValueChange = { purposeText = it },
                    label = { Text("Purpose (e.g., Reply to client)") },
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf(5, 15, 30).forEach { mins ->
                        SystemButton(
                            text = "${mins}M",
                            onClick = { purposeMinutes = mins },
                            glowColor = if (purposeMinutes == mins) SystemCyan else BorderGray,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SystemButton(
                        text = "CANCEL",
                        onClick = { intentionalTarget = null },
                        glowColor = BorderGray,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "OPEN (${purposeMinutes}M)",
                        onClick = {
                            val clean = purposeText.trim().ifEmpty { "Focused ${targetApp.appName} check" }
                            onStartIntentionalSession(targetApp, purposeMinutes, clean) {
                                InstalledAppsHelper.launchApp(context, targetApp.packageName)
                            }
                            intentionalTarget = null
                        },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    // Tier 3 Dopamine Vault Gate Dialog (Direct Gold Unlock)
    vaultGateTarget?.let { (app, info) ->
        val (reason, hardBlocked) = info
        val discountedCost = RankAndPerksEngine.calculateDiscountedRewardCost(
            app.passCostGold,
            perks.senGoldTaxDiscountPercent
        )
        val canAfford = !hardBlocked && stats.gold >= discountedCost

        SystemDialog(
            onDismissRequest = { vaultGateTarget = null },
            title = "${app.appName.uppercase(Locale.US)} SEALED"
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(
                    text = reason,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (hardBlocked) SystemRed else SystemGold
                )

                if (!hardBlocked) {
                    Text(
                        text = "Balance: ${stats.gold} G · ${app.passDurationMinutes}m Pass: $discountedCost G",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextWhite
                    )
                    SystemButton(
                        text = if (canAfford) {
                            "UNLOCK ${app.passDurationMinutes}M PASS ($discountedCost G)"
                        } else {
                            "NEED ${(discountedCost - stats.gold).coerceAtLeast(0)} MORE GOLD"
                        },
                        enabled = canAfford,
                        onClick = {
                            onUnlockVaultApp(app) {
                                InstalledAppsHelper.launchApp(context, app.packageName)
                            }
                            vaultGateTarget = null
                        },
                        glowColor = SystemGold,
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                SystemButton(
                    text = "STAY FOCUSED",
                    onClick = { vaultGateTarget = null },
                    glowColor = SystemCyan,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }

    // Manage Installed App Tiers Dialog
    if (showTierManager) {
        var searchQuery by remember { mutableStateOf("") }
        val filtered = remember(managedApps, searchQuery) {
            val q = searchQuery.trim().lowercase()
            if (q.isEmpty()) managedApps else managedApps.filter {
                it.appName.lowercase().contains(q) || it.packageName.lowercase().contains(q)
            }
        }
        val fieldColors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = SystemCyan,
            unfocusedBorderColor = BorderGray,
            focusedLabelColor = SystemCyan,
            unfocusedLabelColor = TextGray,
            focusedTextColor = TextWhite,
            unfocusedTextColor = TextWhite
        )

        SystemDialog(
            onDismissRequest = { showTierManager = false },
            title = "CLASSIFY INSTALLED APPS"
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    label = { Text("Search installed apps...") },
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                filtered.take(40).forEach { app ->
                    val tier = AppFirewallEngine.parseTier(app.tier)
                    val nextTier = when (tier) {
                        AppTier.ESSENTIAL -> AppTier.INTENTIONAL
                        AppTier.INTENTIONAL -> AppTier.VAULT
                        AppTier.VAULT -> AppTier.ESSENTIAL
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color(0xFF0A111A), RoundedCornerShape(8.dp))
                            .border(0.5.dp, BorderGray, RoundedCornerShape(8.dp))
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = app.appName,
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite,
                            modifier = Modifier.weight(1f)
                        )
                        SystemButton(
                            text = tier.name,
                            onClick = { onUpdateAppTier(app.packageName, nextTier) },
                            glowColor = when (tier) {
                                AppTier.ESSENTIAL -> SystemGreen
                                AppTier.INTENTIONAL -> SystemCyan
                                AppTier.VAULT -> SystemGold
                            }
                        )
                    }
                }
                SystemButton(
                    text = "DONE",
                    onClick = { showTierManager = false },
                    glowColor = SystemCyan,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

@Composable
private fun PermissionRow(
    title: String,
    granted: Boolean,
    actionText: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF0A111A), RoundedCornerShape(8.dp))
            .border(0.5.dp, if (granted) SystemGreen.copy(alpha = 0.45f) else BorderGray, RoundedCornerShape(8.dp))
            .padding(horizontal = 10.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.bodySmall,
            color = if (granted) SystemGreen else TextWhite,
            modifier = Modifier.weight(1f)
        )
        if (granted) {
            Text(
                text = "GRANTED",
                style = MaterialTheme.typography.labelSmall,
                color = SystemGreen,
                fontWeight = FontWeight.Bold
            )
        } else {
            SystemButton(
                text = actionText,
                onClick = onClick,
                glowColor = SystemGold
            )
        }
    }
}

@Composable
private fun AppDockTile(
    name: String,
    badge: String,
    accent: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier
            .background(Color(0xFF0B131E), RoundedCornerShape(8.dp))
            .border(0.8.dp, accent.copy(alpha = 0.35f), RoundedCornerShape(8.dp))
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = name,
            style = MaterialTheme.typography.bodyMedium,
            color = TextWhite,
            fontWeight = FontWeight.Medium,
            modifier = Modifier.weight(1f)
        )
        Text(
            text = badge,
            style = MaterialTheme.typography.labelSmall,
            color = accent,
            fontWeight = FontWeight.Bold
        )
    }
}
