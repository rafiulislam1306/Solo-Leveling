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
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.data.ProjectEntity
import com.example.sololevelingproductivity.data.ProjectMilestoneEntity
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

@Composable
fun ProjectsScreen(
    projects: List<ProjectEntity>,
    milestones: List<ProjectMilestoneEntity>,
    activeProjectId: Int?,
    onOpenNewProject: () -> Unit,
    onUpdateProject: (ProjectEntity, String, String, String) -> Unit,
    onDeleteProject: (ProjectEntity) -> Unit,
    onSetActiveMission: (ProjectEntity) -> Unit,
    onAddMilestone: (Int, String) -> Unit,
    onUpdateMilestone: (ProjectMilestoneEntity, String) -> Unit,
    onToggleMilestone: (ProjectEntity, ProjectMilestoneEntity) -> Unit,
    onDeleteMilestone: (ProjectMilestoneEntity) -> Unit,
    modifier: Modifier = Modifier
) {
    var editingProject by remember { mutableStateOf<ProjectEntity?>(null) }
    var editingMilestone by remember { mutableStateOf<ProjectMilestoneEntity?>(null) }

    Column(
        modifier = modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SystemHeader(title = "PROJECTS / DUNGEONS")

        SystemButton(
            text = "+ NEW PROJECT / DUNGEON",
            onClick = onOpenNewProject,
            glowColor = SystemGold,
            modifier = Modifier.fillMaxWidth()
        )

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            if (projects.isEmpty()) {
                item(key = "empty_projects") {
                    SystemCard(glowColor = BorderGray, modifier = Modifier.fillMaxWidth()) {
                        Text(
                            text = "No projects yet. Tap '+ NEW PROJECT / DUNGEON' to break any goal into concrete daily milestones.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = TextGray
                        )
                    }
                }
            } else {
                items(projects, key = { it.id }) { project ->
                    val projectSteps = milestones.filter { it.projectId == project.id }
                    val doneCount = projectSteps.count { it.isCompleted }
                    val progress = if (projectSteps.isEmpty()) 0f else doneCount.toFloat() / projectSteps.size.toFloat()
                    val isActiveMission = activeProjectId == project.id
                    var newStepText by remember(project.id) { mutableStateOf("") }

                    val accent = when {
                        project.isCompleted -> SystemGreen
                        isActiveMission -> SystemGold
                        else -> SystemCyan
                    }

                    SystemCard(glowColor = accent, modifier = Modifier.fillMaxWidth()) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${project.rank} · ${project.category.uppercase()}" +
                                        if (isActiveMission) " · ACTIVE MISSION" else "",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = accent,
                                    fontWeight = FontWeight.Bold
                                )
                                Spacer(modifier = Modifier.height(3.dp))
                                Text(
                                    text = project.title,
                                    style = MaterialTheme.typography.titleLarge,
                                    color = TextWhite,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    text = "$doneCount / ${projectSteps.size} steps cleared · +${project.xpReward} XP · +${project.goldReward} G",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = TextGray
                                )
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    text = "EDIT",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = SystemCyan,
                                    modifier = Modifier
                                        .clickable { editingProject = project }
                                        .padding(4.dp)
                                )
                                Text(
                                    text = "DEL",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = SystemRed,
                                    modifier = Modifier
                                        .clickable { onDeleteProject(project) }
                                        .padding(4.dp)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(8.dp))
                        SystemProgressBar(progress = progress, barColor = accent)
                        Spacer(modifier = Modifier.height(10.dp))

                        if (!isActiveMission && !project.isCompleted) {
                            SystemButton(
                                text = "SET AS HOME PRIMARY MISSION",
                                onClick = { onSetActiveMission(project) },
                                glowColor = SystemGold,
                                modifier = Modifier.fillMaxWidth()
                            )
                            Spacer(modifier = Modifier.height(10.dp))
                        }

                        SystemDivider(glowColor = BorderGray)
                        Spacer(modifier = Modifier.height(8.dp))

                        // Milestones checklist
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            projectSteps.forEach { step ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(Color(0xFF0A111A), RoundedCornerShape(8.dp))
                                        .border(
                                            0.5.dp,
                                            if (step.isCompleted) SystemGreen.copy(alpha = 0.5f) else BorderGray,
                                            RoundedCornerShape(8.dp)
                                        )
                                        .clickable { onToggleMilestone(project, step) }
                                        .padding(horizontal = 6.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Checkbox(
                                        checked = step.isCompleted,
                                        onCheckedChange = { onToggleMilestone(project, step) },
                                        colors = CheckboxDefaults.colors(
                                            checkedColor = SystemGreen,
                                            uncheckedColor = TextGray
                                        )
                                    )
                                    Text(
                                        text = step.title,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = if (step.isCompleted) TextGray else TextWhite,
                                        textDecoration = if (step.isCompleted) TextDecoration.LineThrough else TextDecoration.None,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Text(
                                        text = "EDIT",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = SystemCyan,
                                        modifier = Modifier
                                            .clickable { editingMilestone = step }
                                            .padding(horizontal = 6.dp, vertical = 4.dp)
                                    )
                                    Text(
                                        text = "✕",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = SystemRed,
                                        modifier = Modifier
                                            .clickable { onDeleteMilestone(step) }
                                            .padding(horizontal = 6.dp, vertical = 4.dp)
                                    )
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        // Inline Add Milestone Row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = newStepText,
                                onValueChange = { newStepText = it },
                                label = { Text("Add milestone step...") },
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
                                enabled = newStepText.isNotBlank(),
                                onClick = {
                                    onAddMilestone(project.id, newStepText.trim())
                                    newStepText = ""
                                },
                                glowColor = SystemCyan
                            )
                        }
                    }
                }
            }
            item(key = "projects_bottom_pad") {
                Spacer(modifier = Modifier.height(24.dp))
            }
        }
    }

    // Edit Project Dialog
    editingProject?.let { proj ->
        var title by remember(proj.id) { mutableStateOf(proj.title) }
        var category by remember(proj.id) { mutableStateOf(proj.category) }
        var rank by remember(proj.id) { mutableStateOf(proj.rank) }
        val fieldColors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = SystemCyan,
            unfocusedBorderColor = BorderGray,
            focusedLabelColor = SystemCyan,
            unfocusedLabelColor = TextGray,
            focusedTextColor = TextWhite,
            unfocusedTextColor = TextWhite
        )
        SystemDialog(
            onDismissRequest = { editingProject = null },
            title = "EDIT PROJECT"
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Project Title") },
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = category,
                    onValueChange = { category = it },
                    label = { Text("Category") },
                    colors = fieldColors,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf("C-Rank", "B-Rank", "A-Rank", "S-Rank").forEach { r ->
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .background(
                                    if (rank == r) Color(0xFF13223A) else Color(0xFF0A111A),
                                    RoundedCornerShape(6.dp)
                                )
                                .border(1.dp, if (rank == r) SystemGold else BorderGray, RoundedCornerShape(6.dp))
                                .clickable { rank = r }
                                .padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(r, style = MaterialTheme.typography.labelSmall, color = if (rank == r) SystemGold else TextGray)
                        }
                    }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    SystemButton(text = "CANCEL", onClick = { editingProject = null }, glowColor = BorderGray)
                    Spacer(modifier = Modifier.width(8.dp))
                    SystemButton(
                        text = "SAVE",
                        enabled = title.isNotBlank(),
                        onClick = {
                            onUpdateProject(proj, title.trim(), category.trim(), rank)
                            editingProject = null
                        },
                        glowColor = SystemCyan
                    )
                }
            }
        }
    }

    // Edit Milestone Dialog
    editingMilestone?.let { step ->
        var stepTitle by remember(step.id) { mutableStateOf(step.title) }
        SystemDialog(
            onDismissRequest = { editingMilestone = null },
            title = "EDIT MILESTONE"
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = stepTitle,
                    onValueChange = { stepTitle = it },
                    label = { Text("Milestone Step") },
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
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                    SystemButton(text = "CANCEL", onClick = { editingMilestone = null }, glowColor = BorderGray)
                    Spacer(modifier = Modifier.width(8.dp))
                    SystemButton(
                        text = "SAVE",
                        enabled = stepTitle.isNotBlank(),
                        onClick = {
                            onUpdateMilestone(step, stepTitle.trim())
                            editingMilestone = null
                        },
                        glowColor = SystemCyan
                    )
                }
            }
        }
    }
}
