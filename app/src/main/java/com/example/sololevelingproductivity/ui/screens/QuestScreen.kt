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
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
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
import com.example.sololevelingproductivity.data.IbadahEntity
import com.example.sololevelingproductivity.data.QuestEntity
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.components.SystemHeader
import com.example.sololevelingproductivity.ui.components.SystemProgressBar
import com.example.sololevelingproductivity.theme.SystemBg
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.theme.BorderGray

@Composable
fun QuestScreen(
    quests: List<QuestEntity>,
    ibadahToday: IbadahEntity?,
    prayerTimes: Map<String, String>,
    onTogglePrayer: (String) -> Unit,
    onCompleteQada: () -> Unit,
    ibadahDebt: Int,
    onAddQuest: (String, QuestDifficulty, Boolean, Int, StatType) -> Unit,
    onDeleteQuest: (QuestEntity) -> Unit,
    onToggleQuest: (QuestEntity) -> Unit,
    onIncrementQuest: (QuestEntity, Int) -> Unit,
    modifier: Modifier = Modifier
) {
    var showAddDialog by remember { mutableStateOf(false) }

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
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                SystemHeader(title = "DAILY QUESTS")

                if (quests.isEmpty()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1f)
                            .padding(16.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "[ SYSTEM ALERT ]\n\nNO ACTIVE QUESTS REGISTERED.\nCLICK '+' TO DESIGN A CUSTOM QUEST.",
                            style = MaterialTheme.typography.bodyLarge,
                            color = SystemRed,
                            textAlign = TextAlign.Center,
                            modifier = Modifier
                                .border(1.dp, SystemRed.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                                .background(SystemRed.copy(alpha = 0.05f))
                                .padding(24.dp)
                        )
                    }
                } else {
                    LazyColumn(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            if (ibadahToday != null) {
                                IbadahFoundationCard(
                                    ibadahToday = ibadahToday,
                                    prayerTimes = prayerTimes,
                                    ibadahDebt = ibadahDebt,
                                    onTogglePrayer = onTogglePrayer,
                                    onCompleteQada = onCompleteQada
                                )
                            }
                        }
                        
                        items(quests) { quest ->
                            QuestItem(
                                quest = quest,
                                onToggle = { onToggleQuest(quest) },
                                onIncrement = { onIncrementQuest(quest, it) },
                                onDelete = { onDeleteQuest(quest) }
                            )
                        }
                    }
                }
            }

            if (showAddDialog) {
                AddQuestDialog(
                    onDismiss = { showAddDialog = false },
                    onConfirm = { name, difficulty, isCounter, target, stat ->
                        onAddQuest(name, difficulty, isCounter, target, stat)
                        showAddDialog = false
                    }
                )
            }
        }
    }
}

@Composable
fun IbadahFoundationCard(
    ibadahToday: IbadahEntity,
    prayerTimes: Map<String, String>,
    ibadahDebt: Int,
    onTogglePrayer: (String) -> Unit,
    onCompleteQada: () -> Unit
) {
    SystemCard(glowColor = SystemGold) {
        Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(
                text = "LAYER 0: IBADAH FOUNDATION",
                style = MaterialTheme.typography.titleLarge,
                color = SystemGold
            )
            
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
                        Text(text = prayer.uppercase(), style = MaterialTheme.typography.bodyLarge, color = if (isCompleted) SystemGreen else TextWhite)
                        Text(text = time, style = MaterialTheme.typography.bodySmall, color = TextGray)
                    }
                    
                    SystemButton(
                        text = if (isCompleted) "COMPLETED" else "LOG",
                        onClick = { onTogglePrayer(prayer) },
                        glowColor = if (isCompleted) SystemGreen else SystemCyan
                    )
                }
            }
            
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
fun QuestItem(
    quest: QuestEntity,
    onToggle: () -> Unit,
    onIncrement: (Int) -> Unit,
    onDelete: () -> Unit
) {
    val difficultyColor = when (quest.difficulty) {
        QuestDifficulty.EASY -> SystemGreen
        QuestDifficulty.MEDIUM -> SystemGold
        QuestDifficulty.HARD -> SystemRed
    }

    SystemCard(
        glowColor = if (quest.isCompleted) SystemGreen else SystemCyan
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = quest.name,
                        style = MaterialTheme.typography.titleLarge,
                        color = TextWhite
                    )
                }
                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = quest.difficulty.name,
                        style = MaterialTheme.typography.labelSmall,
                        color = difficultyColor
                    )
                    Text(
                        text = "•",
                        color = TextGray
                    )
                    Text(
                        text = "+${quest.associatedStat.name}",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemCyan
                    )
                }
            }

            // Delete action
            Text(
                text = "[DELETE]",
                style = MaterialTheme.typography.labelSmall,
                color = SystemRed.copy(alpha = 0.7f),
                modifier = Modifier
                    .clickable { onDelete() }
                    .padding(4.dp)
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        if (quest.isCompleted) {
            Text(
                text = "STATUS: COMPLETED",
                style = MaterialTheme.typography.titleLarge,
                color = SystemGreen,
                modifier = Modifier.align(Alignment.CenterHorizontally)
            )
        } else {
            if (!quest.isCounter) {
                // Checkbox Quest type
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.Center
                ) {
                    SystemButton(
                        text = "COMPLETE QUEST",
                        onClick = onToggle
                    )
                }
            } else {
                // Counter Quest type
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

                    // Increment controls
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        SystemButton(
                            text = "-1",
                            onClick = { onIncrement(-1) }
                        )
                        SystemButton(
                            text = "+1",
                            onClick = { onIncrement(1) }
                        )
                        SystemButton(
                            text = "+10",
                            onClick = { onIncrement(10) }
                        )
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
    onDismiss: () -> Unit,
    onConfirm: (String, QuestDifficulty, Boolean, Int, StatType) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var difficulty by remember { mutableStateOf(QuestDifficulty.EASY) }
    var isCounter by remember { mutableStateOf(false) }
    var targetValue by remember { mutableStateOf("10") }
    var associatedStat by remember { mutableStateOf(StatType.STR) }

    SystemDialog(
        onDismissRequest = onDismiss,
        title = "CREATE QUEST"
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

            // Difficulty selection
            Text("DIFFICULTY:", style = MaterialTheme.typography.labelLarge, color = SystemCyan)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                QuestDifficulty.values().forEach { diff ->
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

            // Stat selection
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

            // Type selection (Checkbox vs Counter)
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

            // If counter, target value input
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

            Spacer(modifier = Modifier.height(12.dp))

            // Action buttons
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
                    text = "CREATE",
                    onClick = {
                        val target = targetValue.toIntOrNull() ?: 1
                        if (name.isNotBlank()) {
                            onConfirm(name, difficulty, isCounter, target, associatedStat)
                        }
                    },
                    enabled = name.isNotBlank()
                )
            }
        }
    }
}
