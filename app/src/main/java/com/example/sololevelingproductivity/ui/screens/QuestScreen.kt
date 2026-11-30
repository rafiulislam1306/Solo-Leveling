package com.example.sololevelingproductivity.ui.screens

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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.RadioButton
import androidx.compose.material3.RadioButtonDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.data.DailyCoreEntity
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.IbadahEntity
import com.example.sololevelingproductivity.data.PenaltyZoneEntity
import com.example.sololevelingproductivity.data.QuestEntity
import com.example.sololevelingproductivity.logic.ActiveStatPerks
import com.example.sololevelingproductivity.logic.AdaptiveCoachEngine
import com.example.sololevelingproductivity.logic.BiologicalSchedule
import com.example.sololevelingproductivity.logic.HydrationPlan
import com.example.sololevelingproductivity.logic.QuestRecurrence
import com.example.sololevelingproductivity.logic.SurvivalOption
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.ui.components.Layer1CoreQuestsCard
import com.example.sololevelingproductivity.ui.components.PenaltyZoneCard
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.components.SystemHeader
import com.example.sololevelingproductivity.ui.components.SystemProgressBar

@Composable
fun QuestScreen(
    quests: List<QuestEntity>,
    ibadahToday: IbadahEntity?,
    dailyCoreToday: DailyCoreEntity?,
    profile: HunterProfileEntity,
    hydrationPlan: HydrationPlan,
    schedule: BiologicalSchedule,
    penaltyZone: PenaltyZoneEntity,
    isPenaltyLockoutActive: Boolean,
    perks: ActiveStatPerks,
    userGold: Int,
    strStat: Int,
    prayerTimes: Map<String, String>,
    ibadahDebt: Int,
    onTogglePrayer: (String) -> Unit,
    onFinalizeIbadahToday: () -> Unit,
    onUpdatePrayerSettings: (String, Double, Double, String) -> Unit,
    onCompleteQada: () -> Unit,
    onSetSkyCondition: (String) -> Unit,
    onLogSunlightMinutes: (Int) -> Unit,
    onLogWaterMl: (Int) -> Unit,
    onToggleSalt: () -> Unit,
    onLogEarlyCaffeine: () -> Unit,
    onCompleteCaffeineBuffer: () -> Unit,
    onToggleCalisthenicsDayType: () -> Unit,
    onToggleCalisthenicsSet: (Int) -> Unit,
    onAddSteps: (Int, Boolean) -> Unit,
    onCompleteDeepRaid: (Int) -> Unit,
    onLogBailout: (Int, String) -> Unit,
    onCompleteMorningBoot: () -> Unit,
    onToggleWarmLight: () -> Unit,
    onSaveBrainDump: (String) -> Unit,
    onToggleGrayscale: () -> Unit,
    onTogglePcShutdown: () -> Unit,
    onFinalizeDailyCore: () -> Unit,
    onAddSurvivalSquats: (Int) -> Unit,
    onCompleteSurvival: (SurvivalOption) -> Unit,
    onDeployVitShield: () -> Unit,
    onAddQuest: (String, QuestDifficulty, Boolean, Int, StatType, QuestRecurrence) -> Unit,
    onUpdateQuest: (QuestEntity, String, QuestDifficulty, Boolean, Int, StatType, QuestRecurrence) -> Unit,
    onDeleteQuest: (QuestEntity) -> Unit,
    onToggleQuest: (QuestEntity) -> Unit,
    onIncrementQuest: (QuestEntity, Int) -> Unit,
    modifier: Modifier = Modifier
) {
    var showAddDialog by remember { mutableStateOf(false) }
    var editingQuest by remember { mutableStateOf<QuestEntity?>(null) }
    var showPrayerSettingsDialog by remember { mutableStateOf(false) }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = Color.Transparent,
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showAddDialog = true },
                containerColor = Color(0xFF13223A),
                contentColor = SystemCyan,
                modifier = Modifier.border(1.dp, SystemCyan, RoundedCornerShape(16.dp))
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add Quest")
            }
        }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            Column(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SystemHeader(title = "DAILY QUESTS")

                // Fix pre-existing Android bug: always render Penalty Zone, Ibadah Foundation, and Layer 1 Core Quests even when custom quests are empty!
                LazyColumn(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    if (penaltyZone.isActive) {
                        item(key = "penalty_zone") {
                            PenaltyZoneCard(
                                penaltyZone = penaltyZone,
                                currentGold = userGold,
                                morningBootWindowLabel = "${schedule.wakeUp} – ${schedule.morningBootEnd}",
                                survivalSquatTarget = perks.survivalSquatTarget,
                                vitAvailableShields = perks.vitAvailableShields,
                                onAddSquats = onAddSurvivalSquats,
                                onCompleteSurvival = onCompleteSurvival,
                                onDeployVitShield = onDeployVitShield
                            )
                        }
                    }

                    if (ibadahToday != null) {
                        item(key = "ibadah_foundation") {
                            IbadahFoundationCard(
                                ibadahToday = ibadahToday,
                                locationLabel = profile.locationLabel,
                                methodLabel = profile.calculationMethod,
                                prayerTimes = prayerTimes,
                                ibadahDebt = ibadahDebt,
                                onTogglePrayer = onTogglePrayer,
                                onFinalizeIbadah = onFinalizeIbadahToday,
                                onOpenSettings = { showPrayerSettingsDialog = true },
                                onCompleteQada = onCompleteQada
                            )
                        }
                    }

                    if (dailyCoreToday != null) {
                        item(key = "layer1_core") {
                            Layer1CoreQuestsCard(
                                record = dailyCoreToday,
                                hydrationPlan = hydrationPlan,
                                schedule = schedule,
                                strStat = strStat,
                                intFocusMultiplier = perks.intFocusMultiplier,
                                isPenaltyExtendedLockout = isPenaltyLockoutActive,
                                onSetSkyCondition = onSetSkyCondition,
                                onLogSunlightMinutes = onLogSunlightMinutes,
                                onLogWaterMl = onLogWaterMl,
                                onToggleSalt = onToggleSalt,
                                onLogEarlyCaffeine = onLogEarlyCaffeine,
                                onCompleteCaffeineBuffer = onCompleteCaffeineBuffer,
                                onToggleCalisthenicsDayType = onToggleCalisthenicsDayType,
                                onToggleCalisthenicsSet = onToggleCalisthenicsSet,
                                onAddSteps = onAddSteps,
                                onCompleteDeepRaid = onCompleteDeepRaid,
                                onLogBailout = onLogBailout,
                                onCompleteMorningBoot = onCompleteMorningBoot,
                                onToggleWarmLight = onToggleWarmLight,
                                onSaveBrainDump = onSaveBrainDump,
                                onToggleGrayscale = onToggleGrayscale,
                                onTogglePcShutdown = onTogglePcShutdown,
                                onFinalizeDailyCore = onFinalizeDailyCore
                            )
                        }
                    }

                    item(key = "custom_header") {
                        Text(
                            text = "LAYER 2: CUSTOM SIDE QUESTS",
                            style = MaterialTheme.typography.labelLarge,
                            color = SystemCyan,
                            modifier = Modifier.padding(top = 4.dp)
                        )
                    }

                    if (quests.isEmpty()) {
                        item(key = "custom_empty") {
                            Text(
                                text = "[ SYSTEM NOTICE ]\nNO CUSTOM SIDE QUESTS REGISTERED.\nTAP '+' TO CREATE A CUSTOM QUEST.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = TextGray,
                                textAlign = TextAlign.Center,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, BorderGray, RoundedCornerShape(8.dp))
                                    .background(Color(0xFF0A1120), RoundedCornerShape(8.dp))
                                    .padding(18.dp)
                            )
                        }
                    } else {
                        items(quests, key = { it.id }) { quest ->
                            QuestItem(
                                quest = quest,
                                onToggle = { onToggleQuest(quest) },
                                onIncrement = { onIncrementQuest(quest, it) },
                                onEdit = { editingQuest = quest },
                                onDelete = { onDeleteQuest(quest) }
                            )
                        }
                    }

                    item(key = "bottom_spacer") {
                        Spacer(modifier = Modifier.height(64.dp))
                    }
                }
            }

            if (showAddDialog) {
                AddQuestDialog(
                    existingQuest = null,
                    onDismiss = { showAddDialog = false },
                    onConfirm = { name, difficulty, isCounter, target, stat, recurrence ->
                        onAddQuest(name, difficulty, isCounter, target, stat, recurrence)
                        showAddDialog = false
                    }
                )
            }

            editingQuest?.let { target ->
                AddQuestDialog(
                    existingQuest = target,
                    onDismiss = { editingQuest = null },
                    onConfirm = { name, difficulty, isCounter, targetVal, stat, recurrence ->
                        onUpdateQuest(target, name, difficulty, isCounter, targetVal, stat, recurrence)
                        editingQuest = null
                    }
                )
            }

            if (showPrayerSettingsDialog) {
                PrayerLocationSettingsDialog(
                    profile = profile,
                    onDismiss = { showPrayerSettingsDialog = false },
                    onSave = { label, lat, lng, method ->
                        onUpdatePrayerSettings(label, lat, lng, method)
                        showPrayerSettingsDialog = false
                    }
                )
            }
        }
    }
}

@Composable
fun IbadahFoundationCard(
    ibadahToday: IbadahEntity,
    locationLabel: String,
    methodLabel: String,
    prayerTimes: Map<String, String>,
    ibadahDebt: Int,
    onTogglePrayer: (String) -> Unit,
    onFinalizeIbadah: () -> Unit,
    onOpenSettings: () -> Unit,
    onCompleteQada: () -> Unit
) {
    SystemCard(glowColor = SystemGold) {
        Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "LAYER 0: IBADAH FOUNDATION",
                        style = MaterialTheme.typography.titleLarge,
                        color = SystemGold
                    )
                    Text(
                        text = "$locationLabel • $methodLabel",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                SystemButton(
                    text = "LOCATION",
                    onClick = onOpenSettings,
                    glowColor = SystemGold
                )
            }

            val prayers = listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")
            val completions = listOf(
                ibadahToday.fajrCompleted,
                ibadahToday.dhuhrCompleted,
                ibadahToday.asrCompleted,
                ibadahToday.maghribCompleted,
                ibadahToday.ishaCompleted
            )

            prayers.forEachIndexed { index, prayer ->
                val time = prayerTimes[prayer] ?: "--:--"
                val isCompleted = completions[index]

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = prayer.uppercase(),
                            style = MaterialTheme.typography.bodyLarge,
                            color = if (isCompleted) SystemGreen else TextWhite
                        )
                        Text(text = time, style = MaterialTheme.typography.bodySmall, color = TextGray)
                    }

                    SystemButton(
                        text = if (isCompleted) "COMPLETED" else "LOG",
                        onClick = { onTogglePrayer(prayer) },
                        glowColor = if (isCompleted) SystemGreen else SystemCyan
                    )
                }
            }

            SystemButton(
                text = if (ibadahToday.evaluated) "IBADAH EVALUATED TODAY" else "EVALUATE END-OF-DAY IBADAH",
                onClick = onFinalizeIbadah,
                enabled = !ibadahToday.evaluated,
                glowColor = SystemGold,
                modifier = Modifier.fillMaxWidth()
            )

            if (ibadahDebt > 0) {
                SystemDivider(glowColor = SystemRed)
                Text(
                    text = "[ SYSTEM WARNING: IBADAH DEBT: $ibadahDebt ]\nGOLD EXPENDITURE FROZEN.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = SystemRed
                )
                SystemButton(
                    text = "LOG QADA (MAKE-UP)",
                    onClick = onCompleteQada,
                    glowColor = SystemGold,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

@Composable
private fun PrayerLocationSettingsDialog(
    profile: HunterProfileEntity,
    onDismiss: () -> Unit,
    onSave: (String, Double, Double, String) -> Unit
) {
    var label by remember { mutableStateOf(profile.locationLabel) }
    var latText by remember { mutableStateOf(profile.latitude.toString()) }
    var lngText by remember { mutableStateOf(profile.longitude.toString()) }
    var method by remember { mutableStateOf(profile.calculationMethod) }

    val methods = listOf("KARACHI", "MUSLIM_WORLD_LEAGUE", "NORTH_AMERICA", "EGYPTIAN", "UMM_AL_QURA")
    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = SystemGold,
        unfocusedBorderColor = BorderGray,
        focusedLabelColor = SystemGold,
        unfocusedLabelColor = TextGray,
        focusedTextColor = TextWhite,
        unfocusedTextColor = TextWhite
    )

    SystemDialog(onDismissRequest = onDismiss, title = "IBADAH LOCATION SETTINGS") {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedTextField(
                value = label,
                onValueChange = { label = it },
                label = { Text("City / Location Label") },
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = latText,
                    onValueChange = { latText = it },
                    label = { Text("Latitude") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    colors = fieldColors,
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = lngText,
                    onValueChange = { lngText = it },
                    label = { Text("Longitude") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    colors = fieldColors,
                    modifier = Modifier.weight(1f)
                )
            }
            Text("CALCULATION METHOD:", style = MaterialTheme.typography.labelLarge, color = SystemGold)
            methods.forEach { m ->
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { method = m }
                ) {
                    RadioButton(
                        selected = method == m,
                        onClick = { method = m },
                        colors = RadioButtonDefaults.colors(selectedColor = SystemGold, unselectedColor = TextGray)
                    )
                    Text(m, style = MaterialTheme.typography.bodySmall, color = TextWhite)
                }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                SystemButton(text = "CANCEL", onClick = onDismiss, glowColor = SystemRed)
                Spacer(modifier = Modifier.width(8.dp))
                SystemButton(
                    text = "SAVE",
                    onClick = {
                        val lat = latText.toDoubleOrNull() ?: profile.latitude
                        val lng = lngText.toDoubleOrNull() ?: profile.longitude
                        onSave(label, lat, lng, method)
                    },
                    glowColor = SystemGold
                )
            }
        }
    }
}

@Composable
fun QuestItem(
    quest: QuestEntity,
    onToggle: () -> Unit,
    onIncrement: (Int) -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    val difficultyColor = when (quest.difficulty) {
        QuestDifficulty.EASY -> SystemGreen
        QuestDifficulty.MEDIUM -> SystemGold
        QuestDifficulty.HARD -> SystemRed
    }
    val recurrenceLabel = AdaptiveCoachEngine.parseRecurrence(quest.recurrence).label.uppercase()

    SystemCard(glowColor = if (quest.isCompleted) SystemGreen else SystemCyan) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = quest.name,
                    style = MaterialTheme.typography.titleLarge,
                    color = TextWhite
                )
                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = recurrenceLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemGold
                    )
                    Text(text = "•", color = TextGray)
                    Text(
                        text = quest.difficulty.name,
                        style = MaterialTheme.typography.labelSmall,
                        color = difficultyColor
                    )
                    Text(text = "•", color = TextGray)
                    Text(
                        text = "+${quest.associatedStat.name}",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemCyan
                    )
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "[EDIT]",
                    style = MaterialTheme.typography.labelSmall,
                    color = SystemCyan,
                    modifier = Modifier
                        .clickable { onEdit() }
                        .padding(4.dp)
                )
                Text(
                    text = "[DEL]",
                    style = MaterialTheme.typography.labelSmall,
                    color = SystemRed.copy(alpha = 0.8f),
                    modifier = Modifier
                        .clickable { onDelete() }
                        .padding(4.dp)
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (quest.isCompleted) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "STATUS: COMPLETED",
                    style = MaterialTheme.typography.titleMedium,
                    color = SystemGreen
                )
                SystemButton(
                    text = "UNDO",
                    onClick = onToggle,
                    glowColor = BorderGray
                )
            }
        } else {
            if (!quest.isCounter) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    SystemButton(text = "COMPLETE QUEST", onClick = onToggle)
                }
            } else {
                val progress = quest.currentValue.toFloat() / quest.targetValue.toFloat()
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "PROGRESS: ${quest.currentValue} / ${quest.targetValue}",
                        style = MaterialTheme.typography.bodyLarge,
                        color = TextWhite
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SystemButton(text = "-1", onClick = { onIncrement(-1) })
                        SystemButton(text = "+1", onClick = { onIncrement(1) })
                        SystemButton(text = "+10", onClick = { onIncrement(10) })
                    }
                }
                Spacer(modifier = Modifier.height(8.dp))
                SystemProgressBar(progress = progress)
            }
        }
    }
}

@Composable
fun AddQuestDialog(
    existingQuest: QuestEntity?,
    onDismiss: () -> Unit,
    onConfirm: (String, QuestDifficulty, Boolean, Int, StatType, QuestRecurrence) -> Unit
) {
    var name by remember(existingQuest?.id) { mutableStateOf(existingQuest?.name ?: "") }
    var difficulty by remember(existingQuest?.id) { mutableStateOf(existingQuest?.difficulty ?: QuestDifficulty.EASY) }
    var isCounter by remember(existingQuest?.id) { mutableStateOf(existingQuest?.isCounter ?: false) }
    var targetValue by remember(existingQuest?.id) { mutableStateOf((existingQuest?.targetValue ?: 10).toString()) }
    var associatedStat by remember(existingQuest?.id) { mutableStateOf(existingQuest?.associatedStat ?: StatType.STR) }
    var recurrence by remember(existingQuest?.id) {
        mutableStateOf(
            existingQuest?.let { AdaptiveCoachEngine.parseRecurrence(it.recurrence) } ?: QuestRecurrence.DAILY
        )
    }

    SystemDialog(
        onDismissRequest = onDismiss,
        title = if (existingQuest == null) "CREATE QUEST" else "EDIT QUEST"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Quest Objective") },
                textStyle = MaterialTheme.typography.bodyLarge,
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

            Text("DIFFICULTY:", style = MaterialTheme.typography.labelLarge, color = SystemCyan)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                QuestDifficulty.entries.forEach { diff ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(
                            selected = (difficulty == diff),
                            onClick = { difficulty = diff },
                            colors = RadioButtonDefaults.colors(selectedColor = SystemCyan, unselectedColor = TextGray)
                        )
                        Text(
                            text = diff.name,
                            style = MaterialTheme.typography.bodyMedium,
                            color = TextWhite,
                            modifier = Modifier.clickable { difficulty = diff }
                        )
                    }
                }
            }

            Text("REWARD ATTRIBUTE:", style = MaterialTheme.typography.labelLarge, color = SystemCyan)
            Column {
                StatType.entries.chunked(3).forEach { rowStats ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        rowStats.forEach { stat ->
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                RadioButton(
                                    selected = (associatedStat == stat),
                                    onClick = { associatedStat = stat },
                                    colors = RadioButtonDefaults.colors(selectedColor = SystemCyan, unselectedColor = TextGray)
                                )
                                Text(
                                    text = stat.name,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = TextWhite,
                                    modifier = Modifier.clickable { associatedStat = stat }
                                )
                            }
                        }
                        if (rowStats.size < 3) {
                            Spacer(modifier = Modifier.width(60.dp))
                        }
                    }
                }
            }

            Text("QUEST TYPE:", style = MaterialTheme.typography.labelLarge, color = SystemCyan)
            Row(modifier = Modifier.fillMaxWidth()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RadioButton(
                        selected = !isCounter,
                        onClick = { isCounter = false },
                        colors = RadioButtonDefaults.colors(selectedColor = SystemCyan, unselectedColor = TextGray)
                    )
                    Text(
                        text = "Checkbox",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextWhite,
                        modifier = Modifier.clickable { isCounter = false }
                    )
                }
                Spacer(modifier = Modifier.width(24.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RadioButton(
                        selected = isCounter,
                        onClick = { isCounter = true },
                        colors = RadioButtonDefaults.colors(selectedColor = SystemCyan, unselectedColor = TextGray)
                    )
                    Text(
                        text = "Counter",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextWhite,
                        modifier = Modifier.clickable { isCounter = true }
                    )
                }
            }

            if (isCounter) {
                OutlinedTextField(
                    value = targetValue,
                    onValueChange = { targetValue = it.filter { char -> char.isDigit() } },
                    label = { Text("Target Goal (Times / Min / Pcs)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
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
            }

            Text("SCHEDULE:", style = MaterialTheme.typography.labelLarge, color = SystemCyan)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                QuestRecurrence.entries.forEach { rec ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(
                            selected = (recurrence == rec),
                            onClick = { recurrence = rec },
                            colors = RadioButtonDefaults.colors(selectedColor = SystemCyan, unselectedColor = TextGray)
                        )
                        Text(
                            text = rec.label,
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite,
                            modifier = Modifier.clickable { recurrence = rec }
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                SystemButton(
                    text = "CANCEL",
                    onClick = onDismiss,
                    glowColor = SystemRed
                )
                Spacer(modifier = Modifier.width(12.dp))
                SystemButton(
                    text = if (existingQuest == null) "CREATE" else "SAVE",
                    onClick = {
                        val target = targetValue.toIntOrNull() ?: 1
                        if (name.isNotBlank()) {
                            onConfirm(name, difficulty, isCounter, target, associatedStat, recurrence)
                        }
                    },
                    enabled = name.isNotBlank()
                )
            }
        }
    }
}
