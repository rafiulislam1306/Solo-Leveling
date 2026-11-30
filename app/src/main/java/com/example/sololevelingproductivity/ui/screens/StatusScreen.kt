package com.example.sololevelingproductivity.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.BiomarkerEntity
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.SystemHistoryEntity
import com.example.sololevelingproductivity.logic.ActiveStatPerks
import com.example.sololevelingproductivity.logic.BiologicalSchedule
import com.example.sololevelingproductivity.logic.ComputedRankAssessment
import com.example.sololevelingproductivity.logic.HydrationPlan
import com.example.sololevelingproductivity.logic.SystemMode
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.components.SystemHeader
import com.example.sololevelingproductivity.ui.components.SystemProgressBar
import kotlin.math.abs

@Composable
fun StatusScreen(
    stats: CharacterStatsEntity,
    profile: HunterProfileEntity,
    hydrationPlan: HydrationPlan,
    schedule: BiologicalSchedule,
    isPenaltyLockoutActive: Boolean,
    biomarkers: BiomarkerEntity,
    rankAssessment: ComputedRankAssessment,
    perks: ActiveStatPerks,
    historyLog: List<SystemHistoryEntity>,
    systemMode: SystemMode,
    onSetSystemMode: (SystemMode) -> Unit,
    onOpenCalibration: () -> Unit,
    onSaveBiomarkers: (Int?, Int?, Int?, Int) -> Unit,
    modifier: Modifier = Modifier
) {
    val scrollState = rememberScrollState()
    var showBiomarkerDialog by remember { mutableStateOf(false) }
    val inGoldDebt = stats.gold < 0

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(scrollState),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        SystemHeader(title = "STATUS")

        // 1. Overview Card (Name, Rank, Title)
        SystemCard(glowColor = SystemCyan) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "NAME: HUNTER (YOU)",
                        style = MaterialTheme.typography.titleLarge,
                        color = TextWhite
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "TITLE: ${stats.equippedTitle}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = SystemCyan
                    )
                }

                val rank = SystemConfig.getHunterRank(stats.level)
                Box(
                    modifier = Modifier
                        .background(color = Color(0xFF13223A), shape = RoundedCornerShape(6.dp))
                        .border(width = 1.dp, color = SystemCyan, shape = RoundedCornerShape(6.dp))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = rank,
                        style = MaterialTheme.typography.labelLarge,
                        color = SystemCyan
                    )
                }
            }
        }

        // 1B. Discipline Engine Mode Switcher (Adaptive Coach vs Strict System)
        SystemCard(
            glowColor = if (systemMode == SystemMode.ADAPTIVE_COACH) SystemGreen else SystemRed
        ) {
            Text(
                text = "DISCIPLINE ENGINE MODE",
                style = MaterialTheme.typography.titleMedium,
                color = if (systemMode == SystemMode.ADAPTIVE_COACH) SystemGreen else SystemRed,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = if (systemMode == SystemMode.ADAPTIVE_COACH) {
                    "Adaptive Coach (Active): Zero guilt, Gentle Restart after missed days, energy-adapted sprints, and 2-min quick starts."
                } else {
                    "Strict System (Active): Full Solo Leveling Penalty Zone sanctions (-50G, -1 SEN, 3h morning lockout) on missed daily core quests."
                },
                style = MaterialTheme.typography.bodySmall,
                color = TextGray
            )
            Spacer(modifier = Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                SystemButton(
                    text = "ADAPTIVE COACH",
                    onClick = { onSetSystemMode(SystemMode.ADAPTIVE_COACH) },
                    glowColor = if (systemMode == SystemMode.ADAPTIVE_COACH) SystemGreen else BorderGray,
                    modifier = Modifier.weight(1f)
                )
                SystemButton(
                    text = "STRICT SYSTEM",
                    onClick = { onSetSystemMode(SystemMode.STRICT_SYSTEM) },
                    glowColor = if (systemMode == SystemMode.STRICT_SYSTEM) SystemRed else BorderGray,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // 2. Level and XP Card
        SystemCard(glowColor = SystemCyan) {
            val xpNeeded = SystemConfig.getXpRequiredForLevel(stats.level)
            val xpProgress = stats.xp.toFloat() / xpNeeded.toFloat()

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "LEVEL: ${stats.level}",
                    style = MaterialTheme.typography.titleLarge,
                    color = TextWhite
                )
                Text(
                    text = "XP: ${stats.xp} / $xpNeeded",
                    style = MaterialTheme.typography.bodyMedium,
                    color = TextGray
                )
            }
            Spacer(modifier = Modifier.height(8.dp))
            SystemProgressBar(progress = xpProgress)
        }

        // 3. Hunter Rank Assessments [R] Card
        SystemCard(glowColor = SystemCyan) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "HUNTER RANK ASSESSMENTS [R]",
                        style = MaterialTheme.typography.titleLarge,
                        color = SystemCyan
                    )
                    Text(
                        text = "Physical [R2] & Cognitive [R3] biomarkers",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                SystemButton(
                    text = "ASSESS",
                    onClick = { showBiomarkerDialog = true },
                    glowColor = SystemCyan
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            SystemDivider(glowColor = SystemCyan)
            Spacer(modifier = Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .background(Color(0xFF0A1426), RoundedCornerShape(8.dp))
                        .border(1.dp, SystemCyan.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                        .padding(10.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("[R2] PHYSICAL", style = MaterialTheme.typography.labelSmall, color = TextGray)
                        Text(rankAssessment.physicalRank, style = MaterialTheme.typography.titleLarge, color = SystemCyan)
                    }
                }
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .background(Color(0xFF1B150A), RoundedCornerShape(8.dp))
                        .border(1.dp, SystemGold.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                        .padding(10.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("[R3] COGNITIVE", style = MaterialTheme.typography.labelSmall, color = TextGray)
                        Text(rankAssessment.cognitiveRank, style = MaterialTheme.typography.titleLarge, color = SystemGold)
                    }
                }
            }

            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = "RHR: ${biomarkers.restingHeartRateBpm?.let { "$it bpm (${rankAssessment.rhrRank})" } ?: "Not logged"}  •  VO2: ${biomarkers.vo2Max?.let { "$it (${rankAssessment.vo2Rank})" } ?: "Not logged"}",
                style = MaterialTheme.typography.bodySmall,
                color = TextWhite
            )
            Text(
                text = "Plank: ${biomarkers.maxPlankSeconds?.let { "${it}s (${rankAssessment.plankRank})" } ?: "Not logged"}  •  Best Focus: ${biomarkers.bestFocusMinutes}m (${rankAssessment.cognitiveRank})",
                style = MaterialTheme.typography.bodySmall,
                color = TextWhite
            )
        }

        // 4. Biological Profile & Circadian Schedule Card
        SystemCard(glowColor = if (isPenaltyLockoutActive) SystemRed else SystemCyan) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "BIOLOGICAL SCHEDULE",
                        style = MaterialTheme.typography.titleLarge,
                        color = if (isPenaltyLockoutActive) SystemRed else SystemCyan
                    )
                    Text(
                        text = "${profile.weightKg} kg • ${profile.activityLevel} • ${profile.locationLabel}",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                SystemButton(
                    text = "CALIBRATE",
                    onClick = onOpenCalibration,
                    glowColor = SystemCyan
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            SystemDivider(glowColor = if (isPenaltyLockoutActive) SystemRed else SystemCyan)
            Spacer(modifier = Modifier.height(10.dp))

            Text(
                text = "Hydration: ${hydrationPlan.totalDailyMl} ml/day (Morning 20%: ${hydrationPlan.morningTargetMl} ml + salt)",
                style = MaterialTheme.typography.bodySmall,
                color = SystemCyan
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Sleep: ${schedule.bedtime} → Wake ${schedule.wakeUp} (${profile.sleepDurationHours}h)",
                style = MaterialTheme.typography.bodySmall,
                color = TextWhite
            )
            Text(
                text = "Caffeine Buffer (+90m): Until ${schedule.caffeineBufferEnd}",
                style = MaterialTheme.typography.bodySmall,
                color = TextWhite
            )
            Text(
                text = "Morning Boot (${schedule.morningBootHours}h${if (isPenaltyLockoutActive) " PENALTY" else ""}): ${schedule.wakeUp} – ${schedule.morningBootEnd}",
                style = MaterialTheme.typography.bodySmall,
                color = if (isPenaltyLockoutActive) SystemRed else SystemCyan,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Warm Light (-90m): ${schedule.warmLightStart}  •  Curfew (-45m): ${schedule.shutdownCurfew}  •  PC Lockout: ${schedule.pcLockout}",
                style = MaterialTheme.typography.bodySmall,
                color = TextGray
            )
        }

        // 5. Stats Attributes & Active Perks [S] Card
        SystemCard(glowColor = SystemCyan) {
            Text(
                text = "ATTRIBUTES & PERKS [S]",
                style = MaterialTheme.typography.titleLarge,
                color = SystemCyan
            )
            Spacer(modifier = Modifier.height(8.dp))
            SystemDivider(glowColor = SystemCyan)
            Spacer(modifier = Modifier.height(12.dp))

            StatRow(
                name = "STRENGTH (STR)",
                value = stats.str,
                desc = "Physical habits, workouts, exercises",
                perk = if (perks.survivalSquatReduction > 0) {
                    "Survival Squats reduced to ${perks.survivalSquatTarget} (-${perks.survivalSquatReduction})"
                } else {
                    "Survival Squats: 100 (gain STR to reduce)"
                }
            )
            StatRow(
                name = "VITALITY (VIT)",
                value = stats.vit,
                desc = "Sleep, hydration, healthy meals, recovery",
                perk = "Streak Shields: ${perks.vitAvailableShields}/${perks.vitMaxShields} • +${perks.vitDetoxSpeedBonusPercent}% Detox Recovery"
            )
            StatRow(
                name = "AGILITY (AGI)",
                value = stats.agi,
                desc = "Stretching, speed, reflexes, cardio",
                perk = "+${perks.agiPaceBonusPercent}% Cardio & Step Mobility Efficiency"
            )
            StatRow(
                name = "INTELLIGENCE (INT)",
                value = stats.intel,
                desc = "Studying, reading, coding, learning",
                perk = "${perks.intFocusMultiplier}x Deep Raid Focus Gold & XP Multiplier"
            )
            StatRow(
                name = "SENSE (SEN)",
                value = stats.sen,
                desc = "Meditation, planning, clean space, focus",
                perk = "Distraction Shield: -${perks.senGoldTaxDiscountPercent}% Store Tax • ${perks.senFreeDistractionMinutesPerDay}m Free/Day"
            )
        }

        // 6. Inventory / Gold Card
        SystemCard(glowColor = if (inGoldDebt) SystemRed else SystemGold) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (inGoldDebt) "GOLD DEBT (LOCKED)" else "GOLD BALANCE",
                        style = MaterialTheme.typography.titleLarge,
                        color = if (inGoldDebt) SystemRed else SystemGold
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = if (inGoldDebt) {
                            "Clear ${abs(stats.gold)} G via Quests or Survival Quest to unlock Store"
                        } else {
                            "Earned from quests (+10 G) & Deep Raids (+1 G / 5m)"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                Text(
                    text = "${stats.gold} G",
                    style = MaterialTheme.typography.displayLarge,
                    color = if (inGoldDebt) SystemRed else SystemGold
                )
            }
        }

        // 7. System Event & Bailout History Log
        SystemCard(glowColor = SystemCyan) {
            Text(
                text = "SYSTEM HISTORY LOG",
                style = MaterialTheme.typography.titleLarge,
                color = SystemCyan
            )
            Spacer(modifier = Modifier.height(8.dp))
            SystemDivider(glowColor = SystemCyan)
            Spacer(modifier = Modifier.height(8.dp))

            if (historyLog.isEmpty()) {
                Text(
                    text = "No critical alerts, bailouts, or evaluations recorded yet.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextGray
                )
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    historyLog.take(12).forEach { event ->
                        val color = when (event.severity) {
                            "CRITICAL" -> SystemRed
                            "WARNING" -> SystemGold
                            else -> SystemGreen
                        }
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(Color(0xFF0A1120), RoundedCornerShape(6.dp))
                                .border(0.5.dp, color.copy(alpha = 0.5f), RoundedCornerShape(6.dp))
                                .padding(8.dp)
                        ) {
                            Text(
                                text = "${event.date} • ${event.category}",
                                style = MaterialTheme.typography.labelSmall,
                                color = color
                            )
                            Text(
                                text = event.message,
                                style = MaterialTheme.typography.bodySmall,
                                color = TextWhite
                            )
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))
    }

    if (showBiomarkerDialog) {
        BiomarkerEditDialog(
            current = biomarkers,
            onDismiss = { showBiomarkerDialog = false },
            onSave = { rhr, vo2, plank, focus ->
                onSaveBiomarkers(rhr, vo2, plank, focus)
                showBiomarkerDialog = false
            }
        )
    }
}

@Composable
private fun BiomarkerEditDialog(
    current: BiomarkerEntity,
    onDismiss: () -> Unit,
    onSave: (Int?, Int?, Int?, Int) -> Unit
) {
    var rhr by remember { mutableStateOf(current.restingHeartRateBpm?.toString() ?: "") }
    var vo2 by remember { mutableStateOf(current.vo2Max?.toString() ?: "") }
    var plank by remember { mutableStateOf(current.maxPlankSeconds?.toString() ?: "") }
    var focus by remember { mutableStateOf(current.bestFocusMinutes.toString()) }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedBorderColor = SystemCyan,
        unfocusedBorderColor = BorderGray,
        focusedLabelColor = SystemCyan,
        unfocusedLabelColor = TextGray,
        focusedTextColor = TextWhite,
        unfocusedTextColor = TextWhite
    )

    SystemDialog(onDismissRequest = onDismiss, title = "LOG BIOMARKERS [R]") {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedTextField(
                value = rhr,
                onValueChange = { rhr = it.filter(Char::isDigit) },
                label = { Text("Resting Heart Rate bpm (E:>75, C:65-70, S:<50)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = vo2,
                onValueChange = { vo2 = it.filter(Char::isDigit) },
                label = { Text("VO2 Max (E:<35, C:40-45, S:>55)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = plank,
                onValueChange = { plank = it.filter(Char::isDigit) },
                label = { Text("Max Plank Hold sec (E:<60, C:150, S:300+)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = focus,
                onValueChange = { focus = it.filter(Char::isDigit) },
                label = { Text("Best Phone-Free Focus min (E:<20, S:90)") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = fieldColors,
                modifier = Modifier.fillMaxWidth()
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                SystemButton(text = "CANCEL", onClick = onDismiss, glowColor = SystemRed)
                Spacer(modifier = Modifier.width(8.dp))
                SystemButton(
                    text = "SAVE",
                    onClick = {
                        onSave(
                            rhr.toIntOrNull(),
                            vo2.toIntOrNull(),
                            plank.toIntOrNull(),
                            focus.toIntOrNull() ?: 0
                        )
                    },
                    glowColor = SystemCyan
                )
            }
        }
    }
}

@Composable
fun StatRow(
    name: String,
    value: Int,
    desc: String,
    perk: String
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = name,
                style = MaterialTheme.typography.bodyLarge,
                color = TextWhite
            )
            Text(
                text = value.toString(),
                style = MaterialTheme.typography.titleLarge,
                color = SystemCyan
            )
        }
        Text(
            text = desc,
            style = MaterialTheme.typography.bodySmall,
            color = TextGray
        )
        Text(
            text = "PERK: $perk",
            style = MaterialTheme.typography.labelSmall,
            color = SystemGreen
        )
        Spacer(modifier = Modifier.height(6.dp))
        SystemDivider(glowColor = BorderGray)
    }
}
