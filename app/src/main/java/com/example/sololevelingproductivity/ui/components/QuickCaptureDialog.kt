package com.example.sololevelingproductivity.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import com.example.sololevelingproductivity.data.AdaptiveCoachEntity
import com.example.sololevelingproductivity.data.ProjectEntity
import com.example.sololevelingproductivity.logic.QuestRecurrence
import com.example.sololevelingproductivity.theme.BorderGray
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite

enum class QuickCaptureTab(val label: String) {
    TASK("TASK"),
    PROJECT("PROJECT"),
    MISSION("MISSION")
}

@Composable
fun QuickCaptureDialog(
    initialTab: QuickCaptureTab = QuickCaptureTab.TASK,
    coach: AdaptiveCoachEntity,
    projects: List<ProjectEntity>,
    onDismiss: () -> Unit,
    onCreateTask: (String, QuestDifficulty, Boolean, Int, StatType, QuestRecurrence, Int?) -> Unit,
    onCreateProject: (String, String, String, List<String>, Boolean) -> Unit,
    onSaveMission: (String, String, Int, String, String, String, String) -> Unit
) {
    var activeTab by remember { mutableStateOf(initialTab) }

    // Task state
    var taskName by remember { mutableStateOf("") }
    var taskRecurrence by remember { mutableStateOf(QuestRecurrence.ONE_TIME) }
    var taskDifficulty by remember { mutableStateOf(QuestDifficulty.MEDIUM) }
    var taskStat by remember { mutableStateOf(StatType.INT) }
    var taskIsCounter by remember { mutableStateOf(false) }
    var taskTargetText by remember { mutableStateOf("5") }
    var linkedProjectId by remember { mutableStateOf<Int?>(null) }

    // Project state
    var projectTitle by remember { mutableStateOf("") }
    var projectCategory by remember { mutableStateOf("Income") }
    var projectRank by remember { mutableStateOf("B-Rank") }
    var projectMilestonesText by remember { mutableStateOf("") }
    var setAsActiveMission by remember { mutableStateOf(true) }

    // Mission state
    var missionTitle by remember { mutableStateOf(coach.primaryMissionTitle) }
    var counterLabel by remember { mutableStateOf(coach.primaryCounterLabel) }
    var counterTargetText by remember { mutableStateOf(coach.primaryCounterTarget.toString()) }
    var wakeLabel by remember { mutableStateOf(coach.wakeTargetLabel) }
    var cutoffLabel by remember { mutableStateOf(coach.cutoffTargetLabel) }
    var jobTitle by remember { mutableStateOf(coach.jobTitle) }
    var jobWindow by remember { mutableStateOf(coach.jobWindowLabel) }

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
        title = "QUICK ADD / MISSION CONTROL"
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // 3-Tab Switcher
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                QuickCaptureTab.entries.forEach { tab ->
                    val selected = activeTab == tab
                    val accent = if (tab == QuickCaptureTab.MISSION) SystemGold else SystemCyan
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .background(
                                color = if (selected) Color(0xFF13223A) else Color(0xFF0A111A),
                                shape = RoundedCornerShape(8.dp)
                            )
                            .border(
                                width = if (selected) 1.dp else 0.5.dp,
                                color = if (selected) accent else BorderGray,
                                shape = RoundedCornerShape(8.dp)
                            )
                            .clickable { activeTab = tab }
                            .padding(vertical = 9.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = tab.label,
                            style = MaterialTheme.typography.labelMedium,
                            color = if (selected) accent else TextGray,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            when (activeTab) {
                QuickCaptureTab.TASK -> {
                    OutlinedTextField(
                        value = taskName,
                        onValueChange = { taskName = it },
                        label = { Text("Task / Quest Title") },
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Text("SCHEDULE:", style = MaterialTheme.typography.labelMedium, color = SystemCyan)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        QuestRecurrence.entries.forEach { rec ->
                            val selected = taskRecurrence == rec
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .background(
                                        if (selected) Color(0xFF13223A) else Color(0xFF0A111A),
                                        RoundedCornerShape(8.dp)
                                    )
                                    .border(
                                        1.dp,
                                        if (selected) SystemCyan else BorderGray,
                                        RoundedCornerShape(8.dp)
                                    )
                                    .clickable { taskRecurrence = rec }
                                    .padding(vertical = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = rec.label,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) SystemCyan else TextGray,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    Text("DIFFICULTY:", style = MaterialTheme.typography.labelMedium, color = SystemCyan)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        QuestDifficulty.entries.forEach { diff ->
                            val selected = taskDifficulty == diff
                            val accent = when (diff) {
                                QuestDifficulty.EASY -> SystemGreen
                                QuestDifficulty.MEDIUM -> SystemGold
                                QuestDifficulty.HARD -> SystemRed
                            }
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .background(
                                        if (selected) Color(0xFF13223A) else Color(0xFF0A111A),
                                        RoundedCornerShape(8.dp)
                                    )
                                    .border(
                                        1.dp,
                                        if (selected) accent else BorderGray,
                                        RoundedCornerShape(8.dp)
                                    )
                                    .clickable { taskDifficulty = diff }
                                    .padding(vertical = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = diff.name,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) accent else TextGray,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    Text("ATTRIBUTE:", style = MaterialTheme.typography.labelMedium, color = SystemCyan)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        StatType.entries.forEach { stat ->
                            val selected = taskStat == stat
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .background(
                                        if (selected) Color(0xFF13223A) else Color(0xFF0A111A),
                                        RoundedCornerShape(6.dp)
                                    )
                                    .border(
                                        1.dp,
                                        if (selected) SystemCyan else BorderGray,
                                        RoundedCornerShape(6.dp)
                                    )
                                    .clickable { taskStat = stat }
                                    .padding(vertical = 7.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = stat.name,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) SystemCyan else TextGray,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { taskIsCounter = !taskIsCounter }
                    ) {
                        Checkbox(
                            checked = taskIsCounter,
                            onCheckedChange = { taskIsCounter = it },
                            colors = CheckboxDefaults.colors(checkedColor = SystemCyan, uncheckedColor = TextGray)
                        )
                        Text(
                            text = "Track as Counter (e.g., 5 outreach DMs)",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite
                        )
                    }

                    if (taskIsCounter) {
                        OutlinedTextField(
                            value = taskTargetText,
                            onValueChange = { taskTargetText = it.filter(Char::isDigit) },
                            label = { Text("Target Count") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = fieldColors,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    if (projects.isNotEmpty()) {
                        Text("LINK TO PROJECT (OPTIONAL):", style = MaterialTheme.typography.labelSmall, color = TextGray)
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(
                                        if (linkedProjectId == null) Color(0xFF13223A) else Color(0xFF0A111A),
                                        RoundedCornerShape(6.dp)
                                    )
                                    .border(
                                        0.5.dp,
                                        if (linkedProjectId == null) SystemCyan else BorderGray,
                                        RoundedCornerShape(6.dp)
                                    )
                                    .clickable { linkedProjectId = null }
                                    .padding(horizontal = 10.dp, vertical = 7.dp)
                            ) {
                                Text("Standalone Task (No Project)", style = MaterialTheme.typography.bodySmall, color = TextWhite)
                            }
                            projects.filter { !it.isCompleted }.take(4).forEach { proj ->
                                val selected = linkedProjectId == proj.id
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(
                                            if (selected) Color(0xFF13223A) else Color(0xFF0A111A),
                                            RoundedCornerShape(6.dp)
                                        )
                                        .border(
                                            0.5.dp,
                                            if (selected) SystemCyan else BorderGray,
                                            RoundedCornerShape(6.dp)
                                        )
                                        .clickable { linkedProjectId = proj.id }
                                        .padding(horizontal = 10.dp, vertical = 7.dp)
                                ) {
                                    Text(proj.title, style = MaterialTheme.typography.bodySmall, color = if (selected) SystemCyan else TextWhite)
                                }
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        SystemButton(text = "CANCEL", onClick = onDismiss, glowColor = BorderGray)
                        Spacer(modifier = Modifier.width(8.dp))
                        SystemButton(
                            text = "ADD TASK",
                            enabled = taskName.isNotBlank(),
                            onClick = {
                                onCreateTask(
                                    taskName.trim(),
                                    taskDifficulty,
                                    taskIsCounter,
                                    taskTargetText.toIntOrNull() ?: 1,
                                    taskStat,
                                    taskRecurrence,
                                    linkedProjectId
                                )
                                onDismiss()
                            },
                            glowColor = SystemCyan
                        )
                    }
                }

                QuickCaptureTab.PROJECT -> {
                    OutlinedTextField(
                        value = projectTitle,
                        onValueChange = { projectTitle = it },
                        label = { Text("Project / Dungeon Title") },
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = projectCategory,
                        onValueChange = { projectCategory = it },
                        label = { Text("Category (Income, Skill, Health, Life)") },
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text("RANK:", style = MaterialTheme.typography.labelMedium, color = SystemCyan)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        listOf("C-Rank", "B-Rank", "A-Rank", "S-Rank").forEach { r ->
                            val selected = projectRank == r
                            Box(
                                modifier = Modifier
                                    .weight(1f)
                                    .background(
                                        if (selected) Color(0xFF13223A) else Color(0xFF0A111A),
                                        RoundedCornerShape(6.dp)
                                    )
                                    .border(1.dp, if (selected) SystemGold else BorderGray, RoundedCornerShape(6.dp))
                                    .clickable { projectRank = r }
                                    .padding(vertical = 8.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = r,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) SystemGold else TextGray,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }
                    OutlinedTextField(
                        value = projectMilestonesText,
                        onValueChange = { projectMilestonesText = it },
                        label = { Text("Milestones (one step per line)") },
                        minLines = 3,
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { setAsActiveMission = !setAsActiveMission }
                    ) {
                        Checkbox(
                            checked = setAsActiveMission,
                            onCheckedChange = { setAsActiveMission = it },
                            colors = CheckboxDefaults.colors(checkedColor = SystemGold, uncheckedColor = TextGray)
                        )
                        Text(
                            text = "Set as Active Primary Mission on Home",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextWhite
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        SystemButton(text = "CANCEL", onClick = onDismiss, glowColor = BorderGray)
                        Spacer(modifier = Modifier.width(8.dp))
                        SystemButton(
                            text = "CREATE PROJECT",
                            enabled = projectTitle.isNotBlank(),
                            onClick = {
                                val steps = projectMilestonesText
                                    .lines()
                                    .map { it.trim() }
                                    .filter { it.isNotEmpty() }
                                onCreateProject(
                                    projectTitle.trim(),
                                    projectCategory.trim().ifBlank { "General" },
                                    projectRank,
                                    steps,
                                    setAsActiveMission
                                )
                                onDismiss()
                            },
                            glowColor = SystemGold
                        )
                    }
                }

                QuickCaptureTab.MISSION -> {
                    OutlinedTextField(
                        value = missionTitle,
                        onValueChange = { missionTitle = it },
                        label = { Text("Primary Mission Title") },
                        colors = fieldColors,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = counterLabel,
                            onValueChange = { counterLabel = it },
                            label = { Text("Daily Counter Label") },
                            colors = fieldColors,
                            modifier = Modifier.weight(1.4f)
                        )
                        OutlinedTextField(
                            value = counterTargetText,
                            onValueChange = { counterTargetText = it.filter(Char::isDigit) },
                            label = { Text("Target") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            colors = fieldColors,
                            modifier = Modifier.weight(0.6f)
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = wakeLabel,
                            onValueChange = { wakeLabel = it },
                            label = { Text("Wake Target") },
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = cutoffLabel,
                            onValueChange = { cutoffLabel = it },
                            label = { Text("Phone Cutoff") },
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = jobTitle,
                            onValueChange = { jobTitle = it },
                            label = { Text("Day Job") },
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = jobWindow,
                            onValueChange = { jobWindow = it },
                            label = { Text("Work Hours") },
                            colors = fieldColors,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        SystemButton(text = "CANCEL", onClick = onDismiss, glowColor = BorderGray)
                        Spacer(modifier = Modifier.width(8.dp))
                        SystemButton(
                            text = "SAVE MISSION",
                            enabled = missionTitle.isNotBlank(),
                            onClick = {
                                onSaveMission(
                                    missionTitle.trim(),
                                    counterLabel.trim(),
                                    counterTargetText.toIntOrNull() ?: coach.primaryCounterTarget,
                                    wakeLabel.trim(),
                                    cutoffLabel.trim(),
                                    jobTitle.trim(),
                                    jobWindow.trim()
                                )
                                onDismiss()
                            },
                            glowColor = SystemGold
                        )
                    }
                }
            }
        }
    }
}
