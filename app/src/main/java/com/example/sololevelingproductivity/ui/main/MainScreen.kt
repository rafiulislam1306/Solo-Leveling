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
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation3.runtime.NavKey
import com.example.sololevelingproductivity.data.AppDatabase
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.RoomSystemRepository
import com.example.sololevelingproductivity.logic.ActivityLevel
import com.example.sololevelingproductivity.logic.SurvivalOption
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemBg
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.screens.QuestScreen
import com.example.sololevelingproductivity.ui.screens.ShopScreen
import com.example.sololevelingproductivity.ui.screens.StatusScreen

@Composable
fun MainScreen(
    onItemClick: (NavKey) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current.applicationContext
    val db = remember { AppDatabase.getDatabase(context) }
    val repository = remember { RoomSystemRepository(db) }
    val viewModel: MainScreenViewModel = viewModel { MainScreenViewModel(repository) }

    val state by viewModel.uiState.collectAsState()
    var showCalibrationDialog by remember { mutableStateOf(false) }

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
                                        onOpenCalibration = { showCalibrationDialog = true },
                                        onSaveBiomarkers = { rhr, vo2, plank, focus ->
                                            viewModel.saveBiomarkers(rhr, vo2, plank, focus)
                                        },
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
                                    onAddQuest = { name, diff, isCounter, target, stat ->
                                        viewModel.addQuest(name, diff, isCounter, target, stat)
                                    },
                                    onDeleteQuest = { viewModel.deleteQuest(it) },
                                    onToggleQuest = { viewModel.toggleQuest(it) },
                                    onIncrementQuest = { quest, valDiff ->
                                        viewModel.incrementQuest(quest, valDiff)
                                    },
                                    modifier = Modifier.padding(16.dp)
                                )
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
            .padding(vertical = 12.dp, horizontal = 16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        val tabGlowColor = { tab: ActiveTab ->
            if (tab == ActiveTab.SHOP) SystemGold else SystemCyan
        }

        ActiveTab.entries.forEach { tab ->
            val isSelected = activeTab == tab
            SystemButton(
                text = tab.name,
                onClick = { onTabSelected(tab) },
                enabled = true,
                glowColor = if (isSelected) tabGlowColor(tab) else Color.Transparent,
                modifier = Modifier
                    .weight(1f)
                    .padding(horizontal = 4.dp)
            )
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
