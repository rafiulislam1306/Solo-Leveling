package com.example.sololevelingproductivity.launcher

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.example.sololevelingproductivity.MainActivity
import com.example.sololevelingproductivity.R
import com.example.sololevelingproductivity.data.AppDatabase
import com.example.sololevelingproductivity.data.DailyCoreEntity
import com.example.sololevelingproductivity.data.HunterProfileEntity
import com.example.sololevelingproductivity.data.OsRuntimeStateEntity
import com.example.sololevelingproductivity.data.SystemHistoryEntity
import com.example.sololevelingproductivity.logic.PenaltyEngine
import com.example.sololevelingproductivity.logic.ProfileEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * Low-power Foreground Service powering Hunter's System OS Phase 2:
 * 1. Listens to real Android lockscreen events (ACTION_SCREEN_OFF / ACTION_USER_PRESENT)
 *    to automatically detect overnight sleep & wake-up without manual entry.
 * 2. Enforces the 3-tier App Discipline Firewall via UsageStatsManager while screen is ON,
 *    intercepting blocked Vault / Deep Raid apps with AppBlockerActivity.
 */
class SystemOsMonitorService : Service() {

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var monitorJob: Job? = null
    private var lastBlockedPackage: String? = null
    private var lastBlockedAtMs: Long = 0L

    private val screenReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent?) {
            val action = intent?.action ?: return
            val nowMs = System.currentTimeMillis()
            serviceScope.launch {
                val db = AppDatabase.getDatabase(applicationContext)
                val runtimeDao = db.osRuntimeStateDao()
                val currentRuntime = runtimeDao.getRuntimeStateDirect() ?: OsRuntimeStateEntity()

                when (action) {
                    Intent.ACTION_SCREEN_OFF -> {
                        runtimeDao.upsert(
                            currentRuntime.copy(
                                lastScreenOffMs = nowMs,
                                lastActiveMs = nowMs
                            )
                        )
                    }

                    Intent.ACTION_USER_PRESENT -> {
                        val profile = db.hunterProfileDao().getProfileDirect() ?: HunterProfileEntity()
                        val todayStr = SleepWakeEngine.getLocalDateString(nowMs)
                        val existingSleep = db.sleepSessionDao().getSleepForDateDirect(todayStr)
                        val detected = SleepWakeEngine.detectOvernightWake(
                            lastScreenOffMs = currentRuntime.lastScreenOffMs,
                            wakeNowMs = nowMs,
                            existingTodaySession = existingSleep,
                            profile = profile,
                            autoDetectEnabled = currentRuntime.autoSleepDetectEnabled
                        )

                        runtimeDao.upsert(currentRuntime.copy(lastActiveMs = nowMs))

                        if (detected != null) {
                            db.sleepSessionDao().upsert(detected)
                            val dailyDao = db.dailyCoreDao()
                            val todayCore = dailyDao.getDailyCoreDirect(todayStr)
                                ?: DailyCoreEntity(
                                    date = todayStr,
                                    p2TargetSteps = profile.stepCurrentTarget
                                )
                            val autoCurfewVerified = detected.curfewHonored &&
                                detected.durationHours >= (profile.sleepDurationHours - 0.5).coerceAtLeast(4.0)
                            if (autoCurfewVerified && !todayCore.r2Completed) {
                                dailyDao.insertOrUpdate(todayCore.copy(r2Completed = true))
                            }
                            db.systemHistoryDao().insertEvent(
                                SystemHistoryEntity(
                                    timestamp = nowMs,
                                    date = todayStr,
                                    category = "OS",
                                    severity = "INFO",
                                    message = "[SYSTEM AWAKENED: Auto-detected sleep ${SleepWakeEngine.formatTime12h(detected.sleptAtMs)} -> ${SleepWakeEngine.formatTime12h(detected.wokeAtMs)} (${detected.durationHours}h · ${detected.quality}).]"
                                )
                            )
                            // Wake Hunter's System OS into the foreground when user unlocks for the day
                            val wakeIntent = Intent(applicationContext, MainActivity::class.java).apply {
                                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                            }
                            runCatching { startActivity(wakeIntent) }
                        }
                    }
                }
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_OFF)
            addAction(Intent.ACTION_USER_PRESENT)
        }
        ContextCompat.registerReceiver(
            this,
            screenReceiver,
            filter,
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        startFirewallLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        runCatching { unregisterReceiver(screenReceiver) }
        monitorJob?.cancel()
        serviceScope.cancel()
        super.onDestroy()
    }

    private fun startFirewallLoop() {
        monitorJob?.cancel()
        monitorJob = serviceScope.launch {
            val powerManager = getSystemService(Context.POWER_SERVICE) as? PowerManager
            while (isActive) {
                try {
                    val isScreenOn = powerManager?.isInteractive ?: true
                    if (isScreenOn && InstalledAppsHelper.hasUsageStatsPermission(applicationContext)) {
                        checkForegroundAppAgainstFirewall()
                    }
                } catch (_: Exception) {
                    // Keep monitor resilient on OEM Android builds
                }
                delay(1500L)
            }
        }
    }

    private suspend fun checkForegroundAppAgainstFirewall() {
        val nowMs = System.currentTimeMillis()
        val db = AppDatabase.getDatabase(applicationContext)
        val runtime = db.osRuntimeStateDao().getRuntimeStateDirect() ?: OsRuntimeStateEntity()
        if (!runtime.osFirewallEnabled) return

        val foregroundPkg = detectCurrentForegroundPackage(nowMs) ?: return
        if (foregroundPkg == packageName || foregroundPkg == "com.android.systemui") return

        val managed = db.managedAppDao().getManagedApp(foregroundPkg) ?: return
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
            if (lastBlockedPackage == foregroundPkg && nowMs - lastBlockedAtMs < 2500L) return
            lastBlockedPackage = foregroundPkg
            lastBlockedAtMs = nowMs

            val shieldIntent = Intent(applicationContext, AppBlockerActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                putExtra(AppBlockerActivity.EXTRA_PACKAGE_NAME, managed.packageName)
                putExtra(AppBlockerActivity.EXTRA_APP_NAME, managed.appName)
                putExtra(AppBlockerActivity.EXTRA_REASON, decision.reason)
                putExtra(
                    AppBlockerActivity.EXTRA_IS_HARD_BLOCKED,
                    decision.status == AppAccessStatus.HARD_BLOCKED
                )
            }
            runCatching { startActivity(shieldIntent) }
        }
    }

    private fun detectCurrentForegroundPackage(nowMs: Long): String? {
        val usm = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return null
        val events = usm.queryEvents(nowMs - 10_000L, nowMs)
        val event = UsageEvents.Event()
        var latestPkg: String? = null
        var latestTime = 0L

        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val isResumed = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                event.eventType == UsageEvents.Event.ACTIVITY_RESUMED
            } else {
                @Suppress("DEPRECATION")
                (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND)
            }
            if (isResumed && event.timeStamp >= latestTime) {
                latestTime = event.timeStamp
                latestPkg = event.packageName
            }
        }
        return latestPkg
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Hunter's System OS Guard",
                NotificationManager.IMPORTANCE_MIN
            ).apply {
                description = "Monitors lockscreen sleep/wake cycles and enforces your 3-tier app firewall."
                setShowBadge(false)
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Hunter's System OS Active")
            .setContentText("Sleep auto-detect & 3-tier discipline firewall armed")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(openIntent)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "hunters_system_os_guard"
        private const val NOTIFICATION_ID = 7001

        fun start(context: Context) {
            val intent = Intent(context, SystemOsMonitorService::class.java)
            runCatching {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            }
        }

        fun stop(context: Context) {
            runCatching {
                context.stopService(Intent(context, SystemOsMonitorService::class.java))
            }
        }
    }
}
