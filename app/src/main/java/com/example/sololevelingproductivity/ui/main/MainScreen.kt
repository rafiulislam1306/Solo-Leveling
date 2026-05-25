package com.example.sololevelingproductivity.ui.main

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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation3.runtime.NavKey
import com.example.sololevelingproductivity.data.AppDatabase
import com.example.sololevelingproductivity.data.RoomSystemRepository
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDialog
import com.example.sololevelingproductivity.ui.components.SystemDivider
import com.example.sololevelingproductivity.ui.screens.QuestScreen
import com.example.sololevelingproductivity.ui.screens.ShopScreen
import com.example.sololevelingproductivity.ui.screens.StatusScreen
import com.example.sololevelingproductivity.theme.SystemBg
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemGreen
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.theme.BorderGray

@Composable
fun MainScreen(
    onItemClick: (NavKey) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current.applicationContext
    val db = remember { AppDatabase.getDatabase(context) }
    val repository = remember { RoomSystemRepository(db) }
    val viewModel: MainScreenViewModel = viewModel { MainScreenViewModel(repository) }

    val state by viewModel.uiState.collectAsState()

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = SystemBg,
        bottomBar = {
            if (!state.isLoading) {
                SystemBottomNavigation(
                    activeTab = state.activeTab,
                    onTabSelected = { viewModel.selectTab(it) }
                )
            }
        }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            if (state.isLoading) {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        CircularProgressIndicator(color = SystemCyan)
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "CONNECTING TO THE SYSTEM...",
                            style = MaterialTheme.typography.bodyMedium,
                            color = SystemCyan
                        )
                    }
                }
            } else {
                // Content of the active tab
                when (state.activeTab) {
                    ActiveTab.STATUS -> {
                        state.stats?.let {
                            StatusScreen(stats = it, modifier = Modifier.padding(16.dp))
                        }
                    }
                    ActiveTab.QUESTS -> {
                        QuestScreen(
                            quests = state.quests,
                            ibadahToday = state.ibadahToday,
                            prayerTimes = state.prayerTimesFormatted,
                            onTogglePrayer = { viewModel.togglePrayer(it) },
                            onCompleteQada = { viewModel.completeQada() },
                            ibadahDebt = state.stats?.ibadahDebt ?: 0,
                            onAddQuest = { name, diff, isCounter, target, stat ->
                                viewModel.addQuest(name, diff, isCounter, target, stat)
                            },
                            onDeleteQuest = { viewModel.deleteQuest(it) },
                            onToggleQuest = { viewModel.toggleQuest(it) },
                            onIncrementQuest = { quest, valDiff ->
                                viewModel.incrementQuest(quest, valDiff)
                            },
                            modifier = Modifier.padding(16.dp)
                        )
                    }
                    ActiveTab.SHOP -> {
                        ShopScreen(
                            rewards = state.rewards,
                            userGold = state.stats?.gold ?: 0,
                            isGoldFrozen = state.stats?.isGoldFrozen ?: false,
                            onAddReward = { name, cost ->
                                viewModel.addReward(name, cost)
                            },
                            onDeleteReward = { viewModel.deleteReward(it) },
                            onPurchaseReward = { viewModel.purchaseReward(it) },
                            modifier = Modifier.padding(16.dp)
                        )
                    }
                }
            }

            // Notification Dialog overlays
            state.notification?.let { notif ->
                when (notif) {
                    is SystemNotification.LevelUp -> {
                        LevelUpOverlay(
                            oldLevel = notif.oldLevel,
                            newLevel = notif.newLevel,
                            rank = notif.rank,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.QuestCompleted -> {
                        QuestCompletedOverlay(
                            questName = notif.questName,
                            xp = notif.xp,
                            gold = notif.gold,
                            stat = notif.statType.name,
                            increase = notif.statIncrease,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                    is SystemNotification.RewardPurchased -> {
                        RewardPurchasedOverlay(
                            rewardName = notif.rewardName,
                            cost = notif.cost,
                            onDismiss = { viewModel.dismissNotification() }
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun SystemBottomNavigation(
    activeTab: ActiveTab,
    onTabSelected: (ActiveTab) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF0C101A))
            .border(width = 0.5.dp, color = BorderGray)
            .padding(vertical = 12.dp, horizontal = 16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        val tabGlowColor = { tab: ActiveTab ->
            if (tab == ActiveTab.SHOP) SystemGold else SystemCyan
        }
        
        ActiveTab.values().forEach { tab ->
            val isSelected = activeTab == tab
            SystemButton(
                text = tab.name,
                onClick = { onTabSelected(tab) },
                enabled = true,
                glowColor = if (isSelected) tabGlowColor(tab) else Color.Transparent,
                modifier = Modifier.weight(1f).padding(horizontal = 4.dp)
            )
        }
    }
}

@Composable
fun LevelUpOverlay(
    oldLevel: Int,
    newLevel: Int,
    rank: String,
    onDismiss: () -> Unit
) {
    SystemDialog(
        onDismissRequest = onDismiss,
        title = "LEVEL UP"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "★ CONGRATULATIONS ★\n\nTHE SYSTEM HAS DETECTED A LEVEL RISE.",
                style = MaterialTheme.typography.bodyLarge,
                color = SystemGold,
                textAlign = TextAlign.Center
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Lvl $oldLevel",
                    style = MaterialTheme.typography.displayLarge.copy(fontSize = 24.sp),
                    color = TextGray
                )
                Text(
                    text = " ➔ ",
                    style = MaterialTheme.typography.displayLarge.copy(fontSize = 24.sp),
                    color = SystemGold
                )
                Text(
                    text = "Lvl $newLevel",
                    style = MaterialTheme.typography.displayLarge.copy(fontSize = 36.sp),
                    color = SystemGold,
                    fontWeight = FontWeight.Bold
                )
            }

            Box(
                modifier = Modifier
                    .background(Color(0xFF1B2A1E), RoundedCornerShape(8.dp))
                    .border(1.dp, SystemGreen, RoundedCornerShape(8.dp))
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    text = "CURRENT HUNTER RANK: $rank",
                    style = MaterialTheme.typography.titleLarge,
                    color = SystemGreen
                )
            }

            Text(
                text = "[ ALL REAL-LIFE ATTRIBUTES HAVE INCREASED BY +1 ]",
                style = MaterialTheme.typography.bodyMedium,
                color = SystemCyan
            )

            SystemButton(
                text = "CONFIRM",
                onClick = onDismiss,
                glowColor = SystemGold,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
fun QuestCompletedOverlay(
    questName: String,
    xp: Int,
    gold: Int,
    stat: String,
    increase: Int,
    onDismiss: () -> Unit
) {
    SystemDialog(
        onDismissRequest = onDismiss,
        title = "QUEST COMPLETED"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "OBJECTIVE CLEARED:\n\"$questName\"",
                style = MaterialTheme.typography.titleLarge,
                color = SystemGreen,
                textAlign = TextAlign.Center
            )

            SystemDivider(glowColor = SystemGreen)

            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalAlignment = Alignment.Start
            ) {
                Text(
                    text = "REWARDS RECEIVED:",
                    style = MaterialTheme.typography.labelLarge,
                    color = SystemCyan
                )
                Text(
                    text = " ➔ EXP: +$xp XP",
                    style = MaterialTheme.typography.bodyLarge,
                    color = TextWhite
                )
                Text(
                    text = " ➔ GOLD: +$gold G",
                    style = MaterialTheme.typography.bodyLarge,
                    color = SystemGold
                )
                Text(
                    text = " ➔ STAT INCREASE: +$increase $stat",
                    style = MaterialTheme.typography.bodyLarge,
                    color = SystemGreen
                )
            }

            SystemButton(
                text = "COLLECT REWARDS",
                onClick = onDismiss,
                glowColor = SystemGreen,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
fun RewardPurchasedOverlay(
    rewardName: String,
    cost: Int,
    onDismiss: () -> Unit
) {
    SystemDialog(
        onDismissRequest = onDismiss,
        title = "INVENTORY RECEIVED"
    ) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "PURCHASE SUCCESSFUL\n\nYOU HAVE REDEEMED:\n\"$rewardName\"",
                style = MaterialTheme.typography.bodyLarge,
                color = TextWhite,
                textAlign = TextAlign.Center
            )

            Box(
                modifier = Modifier
                    .background(Color(0xFF2C2413), RoundedCornerShape(8.dp))
                    .border(1.dp, SystemGold, RoundedCornerShape(8.dp))
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    text = "GOLD DEDUCTED: -$cost G",
                    style = MaterialTheme.typography.titleLarge,
                    color = SystemGold
                )
            }

            SystemButton(
                text = "OK",
                onClick = onDismiss,
                glowColor = SystemGold,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
