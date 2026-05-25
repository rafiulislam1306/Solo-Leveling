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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.config.SystemConfig
import com.example.sololevelingproductivity.data.CharacterStatsEntity
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.components.SystemHeader
import com.example.sololevelingproductivity.ui.components.SystemProgressBar
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.theme.BorderGray

@Composable
fun StatusScreen(
    stats: CharacterStatsEntity,
    modifier: Modifier = Modifier
) {
    val scrollState = rememberScrollState()

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(scrollState),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        SystemHeader(title = "STATUS")

        // 1. Overview Card (Name, Rank, Title)
        SystemCard(
            glowColor = SystemCyan
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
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

                // Rank Badge
                val rank = SystemConfig.getHunterRank(stats.level)
                Box(
                    modifier = Modifier
                        .background(
                            color = Color(0xFF13223A),
                            shape = RoundedCornerShape(6.dp)
                        )
                        .border(
                            width = 1.dp,
                            color = SystemCyan,
                            shape = RoundedCornerShape(6.dp)
                        )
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

        // 2. Level and XP Card
        SystemCard(
            glowColor = SystemCyan
        ) {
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

        // 3. Stats Attributes Card
        SystemCard(
            glowColor = SystemCyan
        ) {
            Text(
                text = "ATTRIBUTES",
                style = MaterialTheme.typography.titleLarge,
                color = SystemCyan
            )
            Spacer(modifier = Modifier.height(8.dp))
            SystemDivider(glowColor = SystemCyan)
            Spacer(modifier = Modifier.height(12.dp))

            StatRow(name = "STRENGTH (STR)", value = stats.str, desc = "Physical habits, workouts, exercises")
            StatRow(name = "VITALITY (VIT)", value = stats.vit, desc = "Sleep, hydration, healthy meals, recovery")
            StatRow(name = "AGILITY (AGI)", value = stats.agi, desc = "Stretching, speed, reflexes, cardio")
            StatRow(name = "INTELLIGENCE (INT)", value = stats.intel, desc = "Studying, reading, coding, learning")
            StatRow(name = "SENSE (SEN)", value = stats.sen, desc = "Meditation, planning, clean space, focus")
        }

        // 4. Inventory / Gold Card
        SystemCard(
            glowColor = SystemGold
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "GOLD BALANCE",
                        style = MaterialTheme.typography.titleLarge,
                        color = SystemGold
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "Earned from completing quests, spent in store",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextGray
                    )
                }
                Text(
                    text = "${stats.gold} G",
                    style = MaterialTheme.typography.displayLarge,
                    color = SystemGold
                )
            }
        }
        
        Spacer(modifier = Modifier.height(16.dp))
    }
}

@Composable
fun StatRow(
    name: String,
    value: Int,
    desc: String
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
            style = MaterialTheme.typography.bodyMedium,
            color = TextGray
        )
        Spacer(modifier = Modifier.height(6.dp))
        SystemDivider(glowColor = BorderGray)
    }
}
