package com.example.sololevelingproductivity.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.data.PenaltyZoneEntity
import com.example.sololevelingproductivity.logic.PenaltyEngine
import com.example.sololevelingproductivity.logic.SurvivalOption
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import kotlinx.coroutines.delay
import kotlin.math.max
import kotlin.math.min

@Composable
fun PenaltyZoneCard(
    penaltyZone: PenaltyZoneEntity,
    currentGold: Int,
    morningBootWindowLabel: String,
    survivalSquatTarget: Int,
    vitAvailableShields: Int,
    onAddSquats: (Int) -> Unit,
    onCompleteSurvival: (SurvivalOption) -> Unit,
    onDeployVitShield: () -> Unit,
    modifier: Modifier = Modifier
) {
    if (!penaltyZone.isActive) return

    var selectedOption by remember { mutableStateOf(SurvivalOption.SQUATS) }
    var meditationRunning by remember { mutableStateOf(false) }
    var meditationRemainingSec by remember { mutableIntStateOf(PenaltyEngine.SURVIVAL_MEDITATION_SECONDS) }

    LaunchedEffect(meditationRunning) {
        while (meditationRunning && meditationRemainingSec > 0) {
            delay(1000L)
            meditationRemainingSec--
            if (meditationRemainingSec == 0) {
                meditationRunning = false
            }
        }
    }

    val squatsDone = min(survivalSquatTarget, penaltyZone.survivalSquatsDone)
    val strSavedReps = max(0, PenaltyEngine.SURVIVAL_SQUATS_TARGET - survivalSquatTarget)
    val medProgress = (PenaltyEngine.SURVIVAL_MEDITATION_SECONDS - meditationRemainingSec).toFloat() /
        PenaltyEngine.SURVIVAL_MEDITATION_SECONDS.toFloat()

    SystemCard(glowColor = SystemRed, modifier = modifier) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = "LAYER 3: PENALTY ZONE [P] ACTIVE",
                style = MaterialTheme.typography.titleLarge,
                color = SystemRed,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Triggered by ${penaltyZone.failedCount} missed Layer 1 quest(s) on ${penaltyZone.sourceDate}. Complete Survival Quest before 12:00 PM.",
                style = MaterialTheme.typography.bodySmall,
                color = TextWhite
            )

            SystemDivider(glowColor = SystemRed)

            // P1 & P2 Sanction summary
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF1F0A0F), RoundedCornerShape(8.dp))
                    .border(1.dp, SystemRed.copy(alpha = 0.6f), RoundedCornerShape(8.dp))
                    .padding(10.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(
                    text = "[P1] Gold Deduction: -${penaltyZone.goldPenaltyApplied} G (Balance: $currentGold G) • -${penaltyZone.decayedSen} SEN",
                    style = MaterialTheme.typography.bodySmall,
                    color = SystemRed
                )
                Text(
                    text = "[P2] Extended 3h Morning Boot Lockout: $morningBootWindowLabel",
                    style = MaterialTheme.typography.bodySmall,
                    color = SystemGold
                )
            }

            // [VIT PERK] Streak Shield Deploy Option
            if (vitAvailableShields > 0) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF0A1829), RoundedCornerShape(8.dp))
                        .border(1.dp, SystemCyan, RoundedCornerShape(8.dp))
                        .padding(10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "[VIT PERK] STREAK SHIELD READY ($vitAvailableShields)",
                            style = MaterialTheme.typography.labelLarge,
                            color = SystemCyan
                        )
                        Text(
                            text = "Refund +${penaltyZone.goldPenaltyApplied} G, restore SEN & lift Penalty Zone.",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite
                        )
                    }
                    SystemButton(
                        text = "DEPLOY",
                        onClick = onDeployVitShield,
                        glowColor = SystemCyan
                    )
                }
            }

            // [P3] Survival Quest Redemption Selector
            Text(
                text = "[P3] SURVIVAL QUEST (WIPES +30 G, RESTORES SEN, LIFTS 3H LOCKOUT)",
                style = MaterialTheme.typography.labelSmall,
                color = SystemGold
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                SystemButton(
                    text = "A: $survivalSquatTarget SQUATS",
                    onClick = { selectedOption = SurvivalOption.SQUATS },
                    glowColor = if (selectedOption == SurvivalOption.SQUATS) SystemGold else Color.Transparent,
                    modifier = Modifier.weight(1f)
                )
                SystemButton(
                    text = "B: 15M BREATH",
                    onClick = { selectedOption = SurvivalOption.MEDITATION },
                    glowColor = if (selectedOption == SurvivalOption.MEDITATION) SystemCyan else Color.Transparent,
                    modifier = Modifier.weight(1f)
                )
            }

            if (selectedOption == SurvivalOption.SQUATS) {
                Text(
                    text = "Bodyweight Squats: $squatsDone / $survivalSquatTarget" +
                        if (strSavedReps > 0) " (STR PERK: -$strSavedReps)" else "",
                    style = MaterialTheme.typography.bodyMedium,
                    color = TextWhite
                )
                SystemProgressBar(
                    progress = squatsDone.toFloat() / survivalSquatTarget.toFloat(),
                    barColor = SystemGold
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SystemButton(
                        text = "+10",
                        onClick = { onAddSquats(10) },
                        glowColor = SystemGold,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "+25",
                        onClick = { onAddSquats(25) },
                        glowColor = SystemGold,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "CLAIM",
                        onClick = { onCompleteSurvival(SurvivalOption.SQUATS) },
                        glowColor = SystemGreen,
                        modifier = Modifier.weight(1f)
                    )
                }
            } else {
                val mins = meditationRemainingSec / 60
                val secs = meditationRemainingSec % 60
                Text(
                    text = "Deep Breathing / Meditation: ${String.format(java.util.Locale.US, "%02d:%02d", mins, secs)} remaining",
                    style = MaterialTheme.typography.bodyMedium,
                    color = SystemCyan
                )
                SystemProgressBar(progress = medProgress, barColor = SystemCyan)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SystemButton(
                        text = if (meditationRunning) "PAUSE" else "START 15M",
                        onClick = { meditationRunning = !meditationRunning },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "COMPLETE & LIFT",
                        onClick = {
                            meditationRunning = false
                            onCompleteSurvival(SurvivalOption.MEDITATION)
                        },
                        glowColor = SystemGreen,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(modifier = Modifier.height(2.dp))
        }
    }
}
