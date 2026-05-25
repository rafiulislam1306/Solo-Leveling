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
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.data.RewardEntity
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.components.SystemHeader
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.theme.BorderGray

@Composable
fun ShopScreen(
    rewards: List<RewardEntity>,
    userGold: Int,
    isGoldFrozen: Boolean,
    onAddReward: (String, Int) -> Unit,
    onDeleteReward: (RewardEntity) -> Unit,
    onPurchaseReward: (RewardEntity) -> Unit,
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
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                SystemHeader(title = "STORE")

                // Display user gold at the top of the store
                SystemCard(glowColor = SystemGold) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "AVAILABLE GOLD:",
                            style = MaterialTheme.typography.titleLarge,
                            color = TextWhite
                        )
                        Text(
                            text = "$userGold G",
                            style = MaterialTheme.typography.titleLarge,
                            color = SystemGold
                        )
                    }
                }

                if (isGoldFrozen) {
                    SystemCard(glowColor = SystemRed) {
                        Text(
                            text = "[ SYSTEM WARNING ]\nALL GOLD PURCHASES FROZEN DUE TO IBADAH DEBT.\nCOMPLETE QADA TO UNLOCK.",
                            style = MaterialTheme.typography.bodyLarge,
                            color = SystemRed,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth()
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
                            text = "[ STORE NOTIFICATION ]\n\nINVENTORY IS CURRENTLY EMPTY.\nCLICK '+' TO INSERT CUSTOM REWARDS\n(e.g., '1 hour gaming = 50 Gold').",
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
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(rewards) { reward ->
                            RewardItem(
                                reward = reward,
                                userGold = userGold,
                                isGoldFrozen = isGoldFrozen,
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
    onPurchase: () -> Unit,
    onDelete: () -> Unit
) {
    val canAfford = userGold >= reward.goldCost && !isGoldFrozen

    SystemCard(
        glowColor = if (canAfford) SystemGold else BorderGray
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = reward.name,
                    style = MaterialTheme.typography.titleLarge,
                    color = TextWhite
                )
                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Cost: ${reward.goldCost} G",
                        style = MaterialTheme.typography.labelSmall,
                        color = SystemGold
                    )
                    Text(
                        text = "•",
                        color = TextGray
                    )
                    Text(
                        text = "Purchased: ${reward.purchaseCount} times",
                        style = MaterialTheme.typography.labelSmall,
                        color = TextGray
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SystemButton(
                    text = "PURCHASE",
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

            Spacer(modifier = Modifier.height(8.dp))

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
