package com.example.sololevelingproductivity.launcher

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import com.example.sololevelingproductivity.data.AppDatabase
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.OsRuntimeStateEntity
import com.example.sololevelingproductivity.logic.PenaltyEngine
import com.example.sololevelingproductivity.logic.ProfileEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * True Native Android AccessibilityService powering Hunter's System OS:
 * 1. Instant (0ms) App Firewall interception on window state changes (no 1.5s polling lag).
 * 2. Reels & Shorts Shield: inspects view resource IDs inside YouTube, Instagram, Facebook,
 *    and TikTok to exit addictive short-form feeds automatically via GLOBAL_ACTION_BACK.
 */
class SystemFirewallAccessibilityService : AccessibilityService() {

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    @Volatile
    private var lastBlockedKey: String? = null

    @Volatile
    private var lastBlockedAtMs: Long = 0L

    @Volatile
    private var lastContentScanAtMs: Long = 0L

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null) return
        val pkg = event.packageName?.toString() ?: return
        if (pkg == packageName || pkg == "com.android.systemui" || pkg == "android") return

        val nowMs = System.currentTimeMillis()
        val eventType = event.eventType

        if (eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            val className = event.className?.toString()
            val nodeHints = if (ShortFormBlockerEngine.isMonitoredShortFormApp(pkg)) {
                collectViewIdHints(rootInActiveWindow)
            } else {
                emptyList()
            }
            evaluateAndEnforce(pkg, className, nodeHints, nowMs)
        } else if (
            eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED &&
            ShortFormBlockerEngine.isMonitoredShortFormApp(pkg) &&
            nowMs - lastContentScanAtMs >= 500L
        ) {
            lastContentScanAtMs = nowMs
            val className = event.className?.toString()
            val nodeHints = collectViewIdHints(rootInActiveWindow)
            if (nodeHints.isNotEmpty()) {
                evaluateShortFormOnly(pkg, className, nodeHints, nowMs)
            }
        }
    }

    private fun evaluateAndEnforce(
        pkg: String,
        className: String?,
        nodeHints: List<String>,
        nowMs: Long
    ) {
        serviceScope.launch {
            runCatching {
                val db = AppDatabase.getDatabase(applicationContext)
                val runtime = db.osRuntimeStateDao().getRuntimeStateDirect() ?: OsRuntimeStateEntity()
                if (!runtime.osFirewallEnabled) return@launch

                val managed = db.managedAppDao().getManagedApp(pkg)
                val liveSessions = db.activeAppSessionDao().getLiveSessionsDirect(nowMs)
                val profile = db.hunterProfileDao().getProfileDirect() ?: HunterProfileEntity()
                val stats = db.characterStatsDao().getStatsDirect()
                val todayStr = SleepWakeEngine.getLocalDateString(nowMs)
                val dailyCore = db.dailyCoreDao().getDailyCoreDirect(todayStr)
                val penaltyZone = db.penaltyZoneDao().getPenaltyZoneDirect() ?: PenaltyEngine.createDefaultPenaltyZone()
                val sleepToday = db.sleepSessionDao().getSleepForDateDirect(todayStr)

                val isDeepRaidActive = runtime.deepRaidStartedAtMs > 0L &&
                    nowMs < runtime.deepRaidStartedAtMs + runtime.deepRaidDurationMinutes * 60_000L
                val penaltyLockout = PenaltyEngine.isPenaltyLockoutActive(penaltyZone, todayStr)
                val bioSchedule = ProfileEngine.calculateBiologicalSchedule(
                    bedtimeHour = profile.bedtimeHour,
                    bedtimeMinute = profile.bedtimeMinute,
                    sleepDurationHours = profile.sleepDurationHours,
                    isPenaltyMode = penaltyLockout
                )
                val isMorningBootActive = SleepWakeEngine.isMorningBootActiveNow(
                    todaySession = sleepToday,
                    profile = profile,
                    morningBootHours = bioSchedule.morningBootHours,
                    f2Completed = dailyCore?.f2Completed == true,
                    nowMs = nowMs
                )
                val isCurfewActive = SleepWakeEngine.isCurfewActiveNow(profile, nowMs)

                if (managed != null) {
                    val decision = AppFirewallEngine.evaluateAccess(
                        app = managed,
                        ctx = AppFirewallContext(
                            activeSessions = liveSessions,
                            isDeepRaidActive = isDeepRaidActive,
                            isMorningBootActive = isMorningBootActive,
                            isCurfewActive = isCurfewActive,
                            isGoldFrozen = stats?.isGoldFrozen == true,
                            inGoldDebt = (stats?.gold ?: 0) < 0,
                            nowMs = nowMs
                        )
                    )
                    val shouldBlock = decision.status == AppAccessStatus.HARD_BLOCKED ||
                        decision.status == AppAccessStatus.LOCKED_VAULT ||
                        decision.status == AppAccessStatus.NEEDS_PURPOSE

                    if (shouldBlock) {
                        triggerFirewallBlock(
                            dedupeKey = "APP:$pkg",
                            pkg = managed.packageName,
                            appName = managed.appName,
                            reason = decision.reason,
                            isHardBlocked = decision.status == AppAccessStatus.HARD_BLOCKED,
                            useBackInsteadOfHome = false,
                            nowMs = nowMs
                        )
                        return@launch
                    }
                }

                // Even when the app itself is open/allowed, enforce the Short-Form (Reels/Shorts) Shield
                if (runtime.shortFormShieldEnabled && ShortFormBlockerEngine.isMonitoredShortFormApp(pkg)) {
                    val shortForm = ShortFormBlockerEngine.detectShortFormScreen(pkg, className, nodeHints)
                    if (shortForm.isShortFormFeed) {
                        triggerFirewallBlock(
                            dedupeKey = "SHORT:$pkg",
                            pkg = pkg,
                            appName = shortForm.platformLabel,
                            reason = shortForm.reason,
                            isHardBlocked = true,
                            useBackInsteadOfHome = true,
                            nowMs = nowMs
                        )
                    }
                }
            }
        }
    }

    private fun evaluateShortFormOnly(
        pkg: String,
        className: String?,
        nodeHints: List<String>,
        nowMs: Long
    ) {
        serviceScope.launch {
            runCatching {
                val db = AppDatabase.getDatabase(applicationContext)
                val runtime = db.osRuntimeStateDao().getRuntimeStateDirect() ?: OsRuntimeStateEntity()
                if (!runtime.osFirewallEnabled || !runtime.shortFormShieldEnabled) return@launch

                val shortForm = ShortFormBlockerEngine.detectShortFormScreen(pkg, className, nodeHints)
                if (shortForm.isShortFormFeed) {
                    triggerFirewallBlock(
                        dedupeKey = "SHORT:$pkg",
                        pkg = pkg,
                        appName = shortForm.platformLabel,
                        reason = shortForm.reason,
                        isHardBlocked = true,
                        useBackInsteadOfHome = true,
                        nowMs = nowMs
                    )
                }
            }
        }
    }

    private fun triggerFirewallBlock(
        dedupeKey: String,
        pkg: String,
        appName: String,
        reason: String,
        isHardBlocked: Boolean,
        useBackInsteadOfHome: Boolean,
        nowMs: Long
    ) {
        if (lastBlockedKey == dedupeKey && nowMs - lastBlockedAtMs < 1800L) return
        lastBlockedKey = dedupeKey
        lastBlockedAtMs = nowMs

        if (useBackInsteadOfHome) {
            performGlobalAction(GLOBAL_ACTION_BACK)
        } else {
            performGlobalAction(GLOBAL_ACTION_HOME)
        }

        val shieldIntent = Intent(applicationContext, AppBlockerActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra(AppBlockerActivity.EXTRA_PACKAGE_NAME, pkg)
            putExtra(AppBlockerActivity.EXTRA_APP_NAME, appName)
            putExtra(AppBlockerActivity.EXTRA_REASON, reason)
            putExtra(AppBlockerActivity.EXTRA_IS_HARD_BLOCKED, isHardBlocked)
        }
        runCatching { startActivity(shieldIntent) }
    }

    /**
     * Bounded BFS traversal (max 60 nodes) collecting viewIdResourceName and content descriptions
     * so we stay ultra-lightweight and battery-friendly on all Android OEMs.
     */
    private fun collectViewIdHints(root: AccessibilityNodeInfo?): List<String> {
        if (root == null) return emptyList()
        val hints = ArrayList<String>(32)
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        var visited = 0

        while (queue.isNotEmpty() && visited < 60) {
            val node = queue.removeFirst()
            visited++
            node.viewIdResourceName?.let { id ->
                if (id.isNotBlank()) hints.add(id)
            }
            node.contentDescription?.toString()?.let { desc ->
                if (desc.length in 3..40) hints.add(desc)
            }
            val childCount = node.childCount
            for (i in 0 until childCount) {
                val child = node.getChild(i)
                if (child != null) queue.add(child)
            }
        }
        return hints
    }

    override fun onInterrupt() {
        // No-op; service resumes automatically on next window event
    }

    override fun onDestroy() {
        serviceScope.cancel()
        super.onDestroy()
    }
}
