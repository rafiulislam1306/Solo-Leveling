package com.example.sololevelingproductivity.launcher

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.sololevelingproductivity.MainActivity
import com.example.sololevelingproductivity.theme.SoloLevelingProductivityTheme
import com.example.sololevelingproductivity.theme.SystemBg
import com.example.sololevelingproductivity.theme.SystemCyan
import com.example.sololevelingproductivity.theme.SystemGold
import com.example.sololevelingproductivity.theme.SystemRed
import com.example.sololevelingproductivity.theme.TextGray
import com.example.sololevelingproductivity.theme.TextWhite
import com.example.sololevelingproductivity.ui.components.SystemButton
import com.example.sololevelingproductivity.ui.components.SystemCard
import com.example.sololevelingproductivity.ui.components.SystemDivider

/**
 * Full-screen Solo Leveling Dark Fantasy firewall shield shown whenever the user
 * attempts to open a sealed Tier 3 Dopamine Vault app or an app blocked by Deep Raid.
 */
class AppBlockerActivity : ComponentActivity() {

    private var blockedAppName by mutableStateOf("Blocked App")
    private var blockReason by mutableStateOf("Sealed by Hunter's System OS Firewall.")
    private var isHardBlocked by mutableStateOf(false)

    private fun readIntentExtras(sourceIntent: Intent?) {
        blockedAppName = sourceIntent?.getStringExtra(EXTRA_APP_NAME) ?: "Blocked App"
        blockReason = sourceIntent?.getStringExtra(EXTRA_REASON)
            ?: "Sealed by Hunter's System OS Firewall."
        isHardBlocked = sourceIntent?.getBooleanExtra(EXTRA_IS_HARD_BLOCKED, false) ?: false
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        readIntentExtras(intent)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        readIntentExtras(intent)

        setContent {
            val accent = if (isHardBlocked) SystemRed else SystemGold
            SoloLevelingProductivityTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = SystemBg
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(SystemBg)
                            .padding(24.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        SystemCard(
                            glowColor = accent,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                Text(
                                    text = if (isHardBlocked) {
                                        "[ HARD LOCK ACTIVE ]"
                                    } else {
                                        "[ ACCESS SEALED BY SYSTEM OS ]"
                                    },
                                    style = MaterialTheme.typography.labelLarge,
                                    color = accent,
                                    fontWeight = FontWeight.Bold
                                )

                                Text(
                                    text = blockedAppName,
                                    style = MaterialTheme.typography.headlineMedium,
                                    color = TextWhite,
                                    textAlign = TextAlign.Center
                                )

                                SystemDivider(glowColor = accent)

                                Text(
                                    text = blockReason,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = TextGray,
                                    textAlign = TextAlign.Center
                                )

                                Spacer(modifier = Modifier.height(6.dp))

                                SystemButton(
                                    text = "RETURN TO SYSTEM OS",
                                    onClick = { returnToSystemHome() },
                                    glowColor = SystemCyan,
                                    modifier = Modifier.fillMaxWidth()
                                )

                                if (!isHardBlocked) {
                                    SystemButton(
                                        text = "UNLOCK PASS / SET PURPOSE",
                                        onClick = { returnToSystemHome() },
                                        glowColor = SystemGold,
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private fun returnToSystemHome() {
        val intent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        startActivity(intent)
        finish()
    }

    companion object {
        const val EXTRA_PACKAGE_NAME = "extra_package_name"
        const val EXTRA_APP_NAME = "extra_app_name"
        const val EXTRA_REASON = "extra_reason"
        const val EXTRA_IS_HARD_BLOCKED = "extra_is_hard_blocked"
    }
}
