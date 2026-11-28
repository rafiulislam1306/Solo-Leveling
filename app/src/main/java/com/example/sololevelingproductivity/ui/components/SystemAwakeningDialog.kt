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
import com.example.sololevelingproductivity.data.DailyCoreEntity
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.SleepSessionEntity
import com.example.sololevelingproductivity.launcher.SleepQualityTier
import com.example.sololevelingproductivity.launcher.SleepWakeEngine
import com.example.sololevelingproductivity.logic.HydrationPlan
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import java.util.Calendar

@Composable
fun SystemAwakeningDialog(
    session: SleepSessionEntity,
    profile: HunterProfileEntity,
    hydrationPlan: HydrationPlan,
    dailyCoreToday: DailyCoreEntity?,
    morningBootHours: Int,
    onAcknowledge: (startRaidMinutes: Int?) -> Unit,
    onCalibrateTimes: (sleptHour: Int, sleptMin: Int, wokeHour: Int, wokeMin: Int) -> Unit,
    onQuickHydrate: (Int) -> Unit,
    onDismiss: () -> Unit
) {
    val directive = remember(session.quality) {
        SleepWakeEngine.buildMorningDirective(session.quality)
    }
    val anchors = remember(session, profile, morningBootHours) {
        SleepWakeEngine.computeLiveWakeAnchors(session, profile, morningBootHours)
    }

    val accent = when (directive.quality) {
        SleepQualityTier.PEAK -> SystemGreen
        SleepQualityTier.STEADY -> SystemCyan
        SleepQualityTier.LOW -> SystemGold
    }

    val sleptCal = remember(session.sleptAtMs) {
        Calendar.getInstance().apply { timeInMillis = session.sleptAtMs }
    }
    val wokeCal = remember(session.wokeAtMs) {
        Calendar.getInstance().apply { timeInMillis = session.wokeAtMs }
    }

    var editingTimes by remember { mutableStateOf(false) }
    var sleptHourText by remember(session.sleptAtMs) { mutableStateOf(sleptCal.get(Calendar.HOUR_OF_DAY).toString()) }
    var sleptMinText by remember(session.sleptAtMs) { mutableStateOf(sleptCal.get(Calendar.MINUTE).toString().padStart(2, '0')) }
    var wokeHourText by remember(session.wokeAtMs) { mutableStateOf(wokeCal.get(Calendar.HOUR_OF_DAY).toString()) }
    var wokeMinText by remember(session.wokeAtMs) { mutableStateOf(wokeCal.get(Calendar.MINUTE).toString().padStart(2, '0')) }

    val waterMl = dailyCoreToday?.c2WaterLoggedMl ?: 0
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
        title = "SYSTEM AWAKENED"
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = directive.headline,
                style = MaterialTheme.typography.labelLarge,
                color = accent,
                fontWeight = FontWeight.Bold
            )

            Text(
                text = "The System woke up with you and calibrated today's pace to your overnight recovery.",
                style = MaterialTheme.typography.bodySmall,
                color = TextGray
            )

            // Detected Sleep Window Telemetry
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF0A1420), RoundedCornerShape(10.dp))
                    .border(1.dp, accent.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${directive.quality.label} · ${if (session.source == "LOCKSCREEN_AUTO") "Auto-Detected" else "Calibrated"}",
                        style = MaterialTheme.typography.labelMedium,
                        color = accent,
                        fontWeight = FontWeight.SemiBold
                    )
                    SystemButton(
                        text = if (editingTimes) "CANCEL" else "ADJUST",
                        onClick = { editingTimes = !editingTimes },
                        glowColor = BorderGray
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SleepStatChip(
                        label = "SLEPT",
                        value = SleepWakeEngine.formatTime12h(session.sleptAtMs),
                        valueColor = TextWhite,
                        modifier = Modifier.weight(1f)
                    )
                    SleepStatChip(
                        label = "WOKE UP",
                        value = SleepWakeEngine.formatTime12h(session.wokeAtMs),
                        valueColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SleepStatChip(
                        label = "REST",
                        value = "${session.durationHours}h",
                        valueColor = accent,
                        modifier = Modifier.weight(1f)
                    )
                }

                Text(
                    text = directive.coachingText,
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )

                Text(
                    text = if (session.curfewHonored) {
                        "✓ Night Curfew Honored (Auto-Verified)"
                    } else {
                        "• Late Sleep Detected (Curfew Missed)"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    color = if (session.curfewHonored) SystemGreen else SystemGold
                )

                if (editingTimes) {
                    SystemDivider(glowColor = BorderGray)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = sleptHourText,
                            onValueChange = { sleptHourText = it.filter(Char::isDigit).take(2) },
                            label = { Text("Slept Hr (0-23)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = sleptMinText,
                            onValueChange = { sleptMinText = it.filter(Char::isDigit).take(2) },
                            label = { Text("Min") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = wokeHourText,
                            onValueChange = { wokeHourText = it.filter(Char::isDigit).take(2) },
                            label = { Text("Woke Hr (0-23)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = wokeMinText,
                            onValueChange = { wokeMinText = it.filter(Char::isDigit).take(2) },
                            label = { Text("Min") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    SystemButton(
                        text = "RECALIBRATE TODAY",
                        onClick = {
                            onCalibrateTimes(
                                sleptHourText.toIntOrNull() ?: profile.bedtimeHour,
                                sleptMinText.toIntOrNull() ?: 0,
                                wokeHourText.toIntOrNull() ?: 5,
                                wokeMinText.toIntOrNull() ?: 0
                            )
                            editingTimes = false
                        },
                        glowColor = SystemCyan,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            // Dynamic Wake-Anchored Circadian Schedule
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                SleepStatChip(
                    label = "MORNING BOOT",
                    value = "Until ${anchors.morningBootEndLabel}",
                    valueColor = SystemCyan,
                    modifier = Modifier.weight(1f)
                )
                SleepStatChip(
                    label = "CAFFEINE UNLOCK",
                    value = anchors.caffeineUnlockLabel,
                    valueColor = SystemGold,
                    modifier = Modifier.weight(1f)
                )
            }

            // Quick Morning Hydration Trigger
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF0A111B), RoundedCornerShape(8.dp))
                    .border(0.5.dp, BorderGray, RoundedCornerShape(8.dp))
                    .padding(10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "1. Morning Hydration",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextWhite,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        text = "$waterMl / ${hydrationPlan.morningTargetMl} ml target",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                if (waterMl >= hydrationPlan.morningTargetMl) {
                    Text(
                        text = "SECURED",
                        style = MaterialTheme.typography.labelMedium,
                        color = SystemGreen,
                        fontWeight = FontWeight.Bold
                    )
                } else {
                    SystemButton(
                        text = "+250ML",
                        onClick = { onQuickHydrate(250) },
                        glowColor = SystemCyan
                    )
                }
            }

            Spacer(modifier = Modifier.height(2.dp))

            SystemButton(
                text = "ARISE — BEGIN TODAY",
                onClick = { onAcknowledge(null) },
                glowColor = SystemCyan,
                modifier = Modifier.fillMaxWidth()
            )
            SystemButton(
                text = "ARISE & START ${directive.recommendedRaidMinutes}M DEEP RAID",
                onClick = { onAcknowledge(directive.recommendedRaidMinutes) },
                glowColor = SystemGold,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
private fun SleepStatChip(
    label: String,
    value: String,
    valueColor: Color,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .background(Color(0xFF070C14), RoundedCornerShape(8.dp))
            .border(0.5.dp, BorderGray, RoundedCornerShape(8.dp))
            .padding(horizontal = 8.dp, vertical = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = TextGray
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodySmall,
            color = valueColor,
            fontWeight = FontWeight.Bold
        )
    }
}
