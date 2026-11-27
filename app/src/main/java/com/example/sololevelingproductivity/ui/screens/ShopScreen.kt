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
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.data.RewardEntity
import com.example.sololevelingproductivity.logic.ActiveStatPerks
import com.example.sololevelingproductivity.logic.RankAndPerksEngine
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
import com.example.sololevelingproductivity.ui.components.SystemHeader
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

@Composable
fun ShopScreen(
    rewards: List<RewardEntity>,
    userGold: Int,
    isGoldFrozen: Boolean,
    perks: ActiveStatPerks,
    freeDistractionMinutesUsed: Int,
    onAddReward: (String, Int) -> Unit,
    onDeleteReward: (RewardEntity) -> Unit,
    onPurchaseReward: (RewardEntity) -> Unit,
    onLoadBlueprintPresets: () -> Unit,
    onUseFreeDistractionMinutes: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    var showAddDialog by remember { mutableStateOf(false) }
    val inGoldDebt = userGold < 0
    val effectiveLocked = isGoldFrozen || inGoldDebt
    val missingPresetCount = RankAndPerksEngine.getMissingBlueprintPresets(rewards).size
    val remainingFreeMin = max(0, perks.senFreeDistractionMinutesPerDay - freeDistractionMinutesUsed)

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = Color.Transparent,
        floatingActionButton = {
            FloatingActionButton(
                onClick = { showAddDialog = true },
                containerColor = Color(0xFF13223A),
                contentColor = SystemGold,
                modifier = Modifier.border(1.dp, SystemGold, RoundedCornerShape(16.dp))
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add Reward")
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
                SystemHeader(title = "DOPAMINE EXCHANGE [E]")

                // [E1] Gold Balance & Earning Summary
                SystemCard(glowColor = if (inGoldDebt) SystemRed else SystemGold) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (inGoldDebt) "GOLD DEBT:" else "AVAILABLE GOLD:",
                                style = MaterialTheme.typography.titleLarge,
                                color = TextWhite
                            )
                            Text(
                                text = "[E1] +10 G / Daily Quest • +1 G / 5m Deep Raid (${perks.intFocusMultiplier}x INT)",
                                style = MaterialTheme.typography.bodySmall,
                                color = TextGray
                            )
                        }
                        Text(
                            text = "$userGold G",
                            style = MaterialTheme.typography.titleLarge,
                            color = if (inGoldDebt) SystemRed else SystemGold
                        )
                    }
                }

                // [S] SEN Distraction Shield Perk Card
                SystemCard(glowColor = SystemCyan) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "[SEN PERK] DISTRACTION SHIELD",
                                style = MaterialTheme.typography.labelLarge,
                                color = SystemCyan
                            )
                            Text(
                                text = "Store Discount: -${perks.senGoldTaxDiscountPercent}% • Free Time: $remainingFreeMin / ${perks.senFreeDistractionMinutesPerDay} min",
                                style = MaterialTheme.typography.bodySmall,
                                color = TextGray
                            )
                        }
                        if (perks.senFreeDistractionMinutesPerDay > 0) {
                            SystemButton(
                                text = if (remainingFreeMin > 0) "CLAIM 5M" else "0M LEFT",
                                onClick = { onUseFreeDistractionMinutes(min(5, remainingFreeMin)) },
                                enabled = remainingFreeMin > 0 && !effectiveLocked,
                                glowColor = SystemCyan
                            )
                        }
                    }
                }

                if (isGoldFrozen) {
                    SystemCard(glowColor = SystemRed) {
                        Text(
                            text = "[ SYSTEM WARNING ]\nALL GOLD PURCHASES FROZEN DUE TO IBADAH DEBT.\nCOMPLETE QADA TO UNLOCK.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = SystemRed,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }

                if (inGoldDebt) {
                    SystemCard(glowColor = SystemRed) {
                        Text(
                            text = "[ SANCTION P1: GOLD DEBT (${abs(userGold)} G) ]\nSTORE FROZEN UNTIL POSITIVE GOLD BALANCE IS RESTORED.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = SystemRed,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }

                if (missingPresetCount > 0) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color(0xFF1B150A), RoundedCornerShape(8.dp))
                            .border(1.dp, SystemGold.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "$missingPresetCount official [E2] presets available",
                            style = MaterialTheme.typography.bodySmall,
                            color = SystemGold
                        )
                        SystemButton(
                            text = "LOAD [E2]",
                            onClick = onLoadBlueprintPresets,
                            glowColor = SystemGold
                        )
                    }
                }

                if (rewards.isEmpty()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1f)
                            .padding(16.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "[ STORE NOTIFICATION ]\n\nINVENTORY IS EMPTY.\nCLICK '+' OR LOAD [E2] PRESETS ABOVE.",
                            style = MaterialTheme.typography.bodyLarge,
                            color = SystemGold,
                            textAlign = TextAlign.Center,
                            modifier = Modifier
                                .border(1.dp, SystemGold.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                                .background(SystemGold.copy(alpha = 0.05f))
                                .padding(24.dp)
                        )
                    }
                } else {
                    LazyColumn(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        items(rewards, key = { it.id }) { reward ->
                            RewardItem(
                                reward = reward,
                                userGold = userGold,
                                isGoldFrozen = effectiveLocked,
                                senDiscountPercent = perks.senGoldTaxDiscountPercent,
                                onPurchase = { onPurchaseReward(reward) },
                                onDelete = { onDeleteReward(reward) }
                            )
                        }
                    }
                }
            }

            if (showAddDialog) {
                AddRewardDialog(
                    onDismiss = { showAddDialog = false },
                    onConfirm = { name, cost ->
                        onAddReward(name, cost)
                        showAddDialog = false
                    }
                )
            }
        }
    }
}

@Composable
fun RewardItem(
    reward: RewardEntity,
    userGold: Int,
    isGoldFrozen: Boolean,
    senDiscountPercent: Int,
    onPurchase: () -> Unit,
    onDelete: () -> Unit
) {
    val effectiveCost = RankAndPerksEngine.calculateDiscountedRewardCost(reward.goldCost, senDiscountPercent)
    val hasDiscount = effectiveCost < reward.goldCost
    val canAfford = userGold >= effectiveCost && !isGoldFrozen

    SystemCard(glowColor = if (canAfford) SystemGold else BorderGray) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = reward.name,
                    style = MaterialTheme.typography.bodyLarge,
                    color = TextWhite
                )
                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Cost: $effectiveCost G",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemGold
                    )
                    if (hasDiscount) {
                        Text(
                            text = "${reward.goldCost} G",
                            style = MaterialTheme.typography.labelSmall.copy(
                                textDecoration = TextDecoration.LineThrough
                            ),
                            color = TextGray
                        )
                        Text(
                            text = "(-$senDiscountPercent% SEN)",
                            style = MaterialTheme.typography.labelSmall,
                            color = SystemGreen
                        )
                    }
                    Text(text = "•", color = TextGray)
                    Text(
                        text = "${reward.purchaseCount}x",
                        style = MaterialTheme.typography.labelSmall,
                        color = TextGray
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                SystemButton(
                    text = "BUY",
                    onClick = onPurchase,
                    enabled = canAfford,
                    glowColor = SystemGold
                )

                Text(
                    text = "[X]",
                    style = MaterialTheme.typography.labelSmall,
                    color = SystemRed.copy(alpha = 0.7f),
                    modifier = Modifier
                        .clickable { onDelete() }
                        .padding(4.dp)
                )
            }
        }
    }
}

@Composable
fun AddRewardDialog(
    onDismiss: () -> Unit,
    onConfirm: (String, Int) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var costVal by remember { mutableStateOf("50") }

    SystemDialog(
        onDismissRequest = onDismiss,
        title = "ADD REWARD"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Reward Name") },
                textStyle = MaterialTheme.typography.bodyLarge,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = SystemGold,
                    unfocusedBorderColor = BorderGray,
                    focusedLabelColor = SystemGold,
                    unfocusedLabelColor = TextGray,
                    focusedTextColor = TextWhite,
                    unfocusedTextColor = TextWhite
                ),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = costVal,
                onValueChange = { costVal = it.filter { char -> char.isDigit() } },
                label = { Text("Gold Cost") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = SystemGold,
                    unfocusedBorderColor = BorderGray,
                    focusedLabelColor = SystemGold,
                    unfocusedLabelColor = TextGray,
                    focusedTextColor = TextWhite,
                    unfocusedTextColor = TextWhite
                ),
                modifier = Modifier.fillMaxWidth()
            )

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
                        val cost = costVal.toIntOrNull() ?: 50
                        if (name.isNotBlank()) {
                            onConfirm(name, cost)
                        }
                    },
                    enabled = name.isNotBlank(),
                    glowColor = SystemGold
                )
            }
        }
    }
}
