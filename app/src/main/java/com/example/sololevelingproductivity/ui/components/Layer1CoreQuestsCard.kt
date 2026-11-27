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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import com.example.sololevelingproductivity.data.DailyCoreEntity
import com.example.sololevelingproductivity.logic.BiologicalSchedule
import com.example.sololevelingproductivity.logic.DailyCoreEngine
import com.example.sololevelingproductivity.logic.HydrationPlan
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import kotlinx.coroutines.delay
import kotlin.math.max
import kotlin.math.roundToInt

@Composable
fun Layer1CoreQuestsCard(
    record: DailyCoreEntity,
    hydrationPlan: HydrationPlan,
    schedule: BiologicalSchedule,
    strStat: Int,
    intFocusMultiplier: Double,
    isPenaltyExtendedLockout: Boolean,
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
    modifier: Modifier = Modifier
) {
    var showDeepRaidDialog by remember { mutableStateOf(false) }
    var brainDumpInput by remember(record.date) { mutableStateOf(record.r2BrainDumpNote) }

    val completedCount = DailyCoreEngine.countCompletedCoreQuests(record)
    val sunlightTarget = DailyCoreEngine.getSunlightTargetMinutes(record.c1SkyCondition)
    val calisthenicsPlan = DailyCoreEngine.getCalisthenicsPlan(record.p1DayType, strStat)

    SystemCard(glowColor = if (completedCount == 10) SystemGreen else SystemCyan, modifier = modifier) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "LAYER 1: NON-NEGOTIABLE QUESTS [Q]",
                        style = MaterialTheme.typography.titleLarge,
                        color = SystemCyan
                    )
                    Text(
                        text = "Complete 10/10 daily to avoid Penalty Zone",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextGray
                    )
                }
                Text(
                    text = "$completedCount / 10",
                    style = MaterialTheme.typography.titleLarge,
                    color = if (completedCount == 10) SystemGreen else SystemGold,
                    fontWeight = FontWeight.Bold
                )
            }

            SystemProgressBar(
                progress = completedCount / 10f,
                barColor = if (completedCount == 10) SystemGreen else SystemCyan
            )

            // --- C1: Morning Sunlight ---
            CoreSubBox(title = "[C1] MORNING SUNLIGHT • +VIT", completed = record.c1Completed) {
                Text(
                    text = "Sky: ${record.c1SkyCondition} • Target: $sunlightTarget min (${record.c1MinutesLogged}/$sunlightTarget min)",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = if (record.c1SkyCondition == "CLEAR") "CLOUDY (20M)" else "CLEAR (10M)",
                        onClick = {
                            onSetSkyCondition(if (record.c1SkyCondition == "CLEAR") "CLOUDY" else "CLEAR")
                        },
                        enabled = !record.c1Completed,
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "+5 MIN",
                        onClick = { onLogSunlightMinutes(5) },
                        enabled = !record.c1Completed,
                        glowColor = SystemGold,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // --- C2: Morning Hydration ---
            CoreSubBox(title = "[C2] MORNING HYDRATION • +VIT", completed = record.c2Completed) {
                Text(
                    text = "Morning 20%: ${record.c2WaterLoggedMl} / ${hydrationPlan.morningTargetMl} ml • Salt: ${if (record.c2SaltLogged) "LOGGED" else "MISSING"}",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = "+250 ML",
                        onClick = { onLogWaterMl(250) },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = if (record.c2SaltLogged) "SALT ✓" else "+MINERAL SALT",
                        onClick = onToggleSalt,
                        glowColor = if (record.c2SaltLogged) SystemGreen else SystemGold,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // --- C3: 90-Min Caffeine Buffer ---
            CoreSubBox(title = "[C3] 90-MIN CAFFEINE BUFFER • +VIT", completed = record.c3Completed) {
                Text(
                    text = "Delay caffeine until ${schedule.caffeineBufferEnd}" +
                        if (record.c3EarlyCaffeineLogged) " (EARLY VIOLATION LOGGED)" else "",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (record.c3EarlyCaffeineLogged) SystemRed else TextWhite
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = "BUFFER HELD",
                        onClick = onCompleteCaffeineBuffer,
                        enabled = !record.c3Completed && !record.c3EarlyCaffeineLogged,
                        glowColor = SystemGreen,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "EARLY CAFFEINE",
                        onClick = onLogEarlyCaffeine,
                        enabled = !record.c3Completed && !record.c3EarlyCaffeineLogged,
                        glowColor = SystemRed,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // --- P1: Progressive Calisthenics ---
            CoreSubBox(
                title = "[P1] CALISTHENICS (DAY ${record.p1DayType}) • +STR",
                completed = record.p1Completed
            ) {
                calisthenicsPlan.forEach { ex ->
                    Text(
                        text = "• ${ex.name}: ${ex.sets} × ${ex.targetPerSet} ${ex.unit}",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextWhite
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = if (record.p1Set1Done) "S1 ✓" else "SET 1",
                        onClick = { onToggleCalisthenicsSet(1) },
                        enabled = !record.p1Completed,
                        glowColor = if (record.p1Set1Done) SystemGreen else SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = if (record.p1Set2Done) "S2 ✓" else "SET 2",
                        onClick = { onToggleCalisthenicsSet(2) },
                        enabled = !record.p1Completed,
                        glowColor = if (record.p1Set2Done) SystemGreen else SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = if (record.p1Set3Done) "S3 ✓" else "SET 3",
                        onClick = { onToggleCalisthenicsSet(3) },
                        enabled = !record.p1Completed,
                        glowColor = if (record.p1Set3Done) SystemGreen else SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                }
                if (!record.p1Completed) {
                    SystemButton(
                        text = "SWITCH DAY ${if (record.p1DayType == "A") "B" else "A"}",
                        onClick = onToggleCalisthenicsDayType,
                        glowColor = SystemGold,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            // --- P2: Dynamic Steps ---
            CoreSubBox(title = "[P2] DYNAMIC STEPS • +AGI", completed = record.p2Completed) {
                Text(
                    text = "${record.p2StepsLogged} / ${record.p2TargetSteps} steps • Sedentary Breaks: ${record.p2SedentaryBreaks}",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
                SystemProgressBar(
                    progress = record.p2StepsLogged.toFloat() / max(1, record.p2TargetSteps).toFloat(),
                    barColor = if (record.p2Completed) SystemGreen else SystemCyan
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = "+300 BREAK",
                        onClick = { onAddSteps(DailyCoreEngine.SEDENTARY_BREAK_STEPS, true) },
                        glowColor = SystemGold,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "+1000 STEPS",
                        onClick = { onAddSteps(1000, false) },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // --- F1: The Deep Raid ---
            CoreSubBox(title = "[F1] THE DEEP RAID (90M LOCK) • +INT", completed = record.f1Completed) {
                val estFocusGold = (18 * intFocusMultiplier).roundToInt()
                Text(
                    text = "Mints +1 G/5m (${intFocusMultiplier}x INT = +$estFocusGold G) + 10 G bonus • Logged: ${record.f1FocusedMinutes}m (+${record.f1GoldMinted} G)",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
                SystemButton(
                    text = if (record.f1Completed) "START BONUS RAID" else "ENTER 90M DEEP RAID",
                    onClick = { showDeepRaidDialog = true },
                    glowColor = SystemGold,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // --- F2: Morning Boot Sequence ---
            CoreSubBox(title = "[F2] MORNING BOOT (${schedule.morningBootHours}H) • +SEN", completed = record.f2Completed) {
                Text(
                    text = "Phone-free window: ${schedule.wakeUp} – ${schedule.morningBootEnd}" +
                        if (isPenaltyExtendedLockout) " (3H PENALTY LOCKOUT)" else "",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (isPenaltyExtendedLockout) SystemRed else TextWhite
                )
                SystemButton(
                    text = if (record.f2Completed) "BOOT COMPLETED ✓" else "COMPLETE MORNING BOOT",
                    onClick = onCompleteMorningBoot,
                    enabled = !record.f2Completed,
                    glowColor = SystemGreen,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // --- R1: Circadian Warm Lighting ---
            CoreSubBox(title = "[R1] CIRCADIAN WARM LIGHTING • +VIT", completed = record.r1Completed) {
                Text(
                    text = "Start warm amber light at ${schedule.warmLightStart} (-90m before bedtime)",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
                SystemButton(
                    text = if (record.r1WarmFilterOn) "WARM AMBER FILTER: ON" else "ACTIVATE WARM FILTER",
                    onClick = onToggleWarmLight,
                    glowColor = if (record.r1WarmFilterOn) SystemGold else SystemCyan,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // --- R2: Cognitive Offload Brain-Dump ---
            CoreSubBox(title = "[R2] COGNITIVE OFFLOAD BRAIN-DUMP • +SEN", completed = record.r2Completed) {
                OutlinedTextField(
                    value = brainDumpInput,
                    onValueChange = { brainDumpInput = it },
                    label = { Text("Tomorrow's top priorities / mental offload") },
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
                SystemButton(
                    text = if (record.r2Completed) "UPDATE BRAIN-DUMP" else "SAVE & COMPLETE R2",
                    onClick = { onSaveBrainDump(brainDumpInput) },
                    enabled = brainDumpInput.isNotBlank(),
                    glowColor = SystemGreen,
                    modifier = Modifier.fillMaxWidth()
                )
            }

            // --- R3: Night Detox & PC Lockout ---
            CoreSubBox(title = "[R3] NIGHT DETOX & ${schedule.pcLockout} LOCKOUT • +VIT", completed = record.r3Completed) {
                Text(
                    text = "Shutdown curfew: ${schedule.shutdownCurfew} (-45m) • PC Lockout: ${schedule.pcLockout}",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextWhite
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    SystemButton(
                        text = if (record.r3GrayscaleActive) "GRAYSCALE: ON" else "GRAYSCALE MODE",
                        onClick = onToggleGrayscale,
                        glowColor = if (record.r3GrayscaleActive) SystemGreen else SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = if (record.r3PcShutdownVerified) "PC LOCKED ✓" else "VERIFY PC OFF",
                        onClick = onTogglePcShutdown,
                        glowColor = if (record.r3PcShutdownVerified) SystemGreen else SystemGold,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            SystemDivider(glowColor = BorderGray)

            SystemButton(
                text = if (record.evaluated) "LAYER 1 EVALUATED FOR TODAY" else "EVALUATE END-OF-DAY LAYER 1",
                onClick = onFinalizeDailyCore,
                enabled = !record.evaluated,
                glowColor = if (completedCount == 10) SystemGreen else SystemRed,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }

    if (showDeepRaidDialog) {
        DeepRaidDialog(
            intFocusMultiplier = intFocusMultiplier,
            onCompleteRaid = { minutes ->
                showDeepRaidDialog = false
                onCompleteDeepRaid(minutes)
            },
            onConfirmBailout = { elapsedMin, reason ->
                showDeepRaidDialog = false
                onLogBailout(elapsedMin, reason)
            }
        )
    }
}

@Composable
private fun CoreSubBox(
    title: String,
    completed: Boolean,
    content: @Composable () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF0A1120), RoundedCornerShape(8.dp))
            .border(
                1.dp,
                if (completed) SystemGreen.copy(alpha = 0.7f) else BorderGray,
                RoundedCornerShape(8.dp)
            )
            .padding(10.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = title,
                style = MaterialTheme.typography.labelLarge,
                color = if (completed) SystemGreen else SystemCyan
            )
            if (completed) {
                Text(
                    text = "CLEARED",
                    style = MaterialTheme.typography.labelSmall,
                    color = SystemGreen,
                    fontWeight = FontWeight.Bold
                )
            }
        }
        content()
    }
}

@Composable
private fun DeepRaidDialog(
    intFocusMultiplier: Double,
    onCompleteRaid: (Int) -> Unit,
    onConfirmBailout: (Int, String) -> Unit
) {
    val totalSeconds = DailyCoreEngine.DEEP_RAID_MINUTES * 60
    var remainingSeconds by remember { mutableIntStateOf(totalSeconds) }
    var running by remember { mutableStateOf(true) }
    var showBailout by remember { mutableStateOf(false) }
    var bailoutCooldown by remember { mutableIntStateOf(10) }
    var bailoutReason by remember { mutableStateOf("") }

    LaunchedEffect(running, showBailout) {
        while (running && !showBailout && remainingSeconds > 0) {
            delay(1000L)
            remainingSeconds--
            if (remainingSeconds == 0) {
                running = false
            }
        }
    }

    LaunchedEffect(showBailout) {
        if (showBailout) {
            bailoutCooldown = 10
            while (bailoutCooldown > 0) {
                delay(1000L)
                bailoutCooldown--
            }
        }
    }

    val elapsedMinutes = (totalSeconds - remainingSeconds) / 60
    val mintedSoFar = DailyCoreEngine.calculateDeepRaidFocusGold(elapsedMinutes, intFocusMultiplier)
    val mins = remainingSeconds / 60
    val secs = remainingSeconds % 60

    SystemDialog(onDismissRequest = {}, title = "DUNGEON RAID: 90M FOCUS LOCK") {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = String.format(java.util.Locale.US, "%02d:%02d", mins, secs),
                style = MaterialTheme.typography.displayLarge,
                color = SystemCyan,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = "Live Gold Minted (${intFocusMultiplier}x INT): +$mintedSoFar G",
                style = MaterialTheme.typography.bodyMedium,
                color = SystemGold
            )

            if (!showBailout) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SystemButton(
                        text = if (running) "PAUSE" else "RESUME",
                        onClick = { running = !running },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = "COMPLETE 90M",
                        onClick = { onCompleteRaid(DailyCoreEngine.DEEP_RAID_MINUTES) },
                        glowColor = SystemGreen,
                        modifier = Modifier.weight(1f)
                    )
                }
                SystemButton(
                    text = "EMERGENCY BAILOUT (10S)",
                    onClick = { showBailout = true },
                    glowColor = SystemRed,
                    modifier = Modifier.fillMaxWidth()
                )
            } else {
                Text(
                    text = "EMERGENCY BAILOUT PROTOCOL — WAIT ${bailoutCooldown}S & LOG REASON",
                    style = MaterialTheme.typography.labelSmall,
                    color = SystemRed
                )
                OutlinedTextField(
                    value = bailoutReason,
                    onValueChange = { bailoutReason = it },
                    label = { Text("Reason for breaking Focus Lock") },
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = SystemRed,
                        unfocusedBorderColor = BorderGray,
                        focusedLabelColor = SystemRed,
                        unfocusedLabelColor = TextGray,
                        focusedTextColor = TextWhite,
                        unfocusedTextColor = TextWhite
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    SystemButton(
                        text = "RETURN TO RAID",
                        onClick = { showBailout = false },
                        glowColor = SystemCyan,
                        modifier = Modifier.weight(1f)
                    )
                    SystemButton(
                        text = if (bailoutCooldown > 0) "WAIT (${bailoutCooldown}S)" else "ABORT RAID",
                        onClick = { onConfirmBailout(elapsedMinutes, bailoutReason) },
                        enabled = bailoutCooldown == 0 && bailoutReason.isNotBlank(),
                        glowColor = SystemRed,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(modifier = Modifier.height(2.dp))
        }
    }
}
