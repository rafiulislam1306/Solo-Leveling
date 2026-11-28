package com.example.sololevelingproductivity.launcher

import com.example.sololevelingproductivity.data.ActiveAppSessionEntity
import com.example.sololevelingproductivity.data.ManagedAppEntity

enum class AppTier(val label: String) {
    ESSENTIAL("Tier 1 · Essential"),
    INTENTIONAL("Tier 2 · Intentional"),
    VAULT("Tier 3 · Dopamine Vault")
}

enum class AppAccessStatus {
    OPEN,
    NEEDS_PURPOSE,
    PASS_ACTIVE,
    LOCKED_VAULT,
    HARD_BLOCKED
}

data class AppFirewallContext(
    val activeSessions: List<ActiveAppSessionEntity>,
    val isDeepRaidActive: Boolean,
    val isMorningBootActive: Boolean,
    val isCurfewActive: Boolean,
    val isGoldFrozen: Boolean,
    val inGoldDebt: Boolean,
    val nowMs: Long
)

data class AppAccessDecision(
    val status: AppAccessStatus,
    val reason: String,
    val activeSession: ActiveAppSessionEntity? = null
)

object AppFirewallEngine {
    const val ALL_VAULT_WILDCARD = "ALL_VAULT"

    fun parseTier(raw: String): AppTier {
        return runCatching { AppTier.valueOf(raw) }.getOrDefault(AppTier.INTENTIONAL)
    }

    fun evaluateAccess(app: ManagedAppEntity, ctx: AppFirewallContext): AppAccessDecision {
        val tier = parseTier(app.tier)

        // Tier 1 Essential utilities are NEVER blocked so emergency/core phone access stays safe
        if (tier == AppTier.ESSENTIAL) {
            return AppAccessDecision(
                status = AppAccessStatus.OPEN,
                reason = "Tier 1 Essential tool — instant distraction-free access."
            )
        }

        val liveSession = ctx.activeSessions.firstOrNull { session ->
            if (session.expiresAtMs <= ctx.nowMs) return@firstOrNull false
            if (session.packageName == app.packageName) return@firstOrNull true
            tier == AppTier.VAULT && session.packageName == ALL_VAULT_WILDCARD
        }

        if (tier == AppTier.INTENTIONAL) {
            if (ctx.isDeepRaidActive) {
                return AppAccessDecision(
                    status = AppAccessStatus.HARD_BLOCKED,
                    reason = "Deep Raid Focus Lock is active. Finish or bail out of your raid first."
                )
            }
            if (liveSession != null) {
                return AppAccessDecision(
                    status = AppAccessStatus.PASS_ACTIVE,
                    reason = "Intentional timebox active: ${liveSession.purpose}",
                    activeSession = liveSession
                )
            }
            return AppAccessDecision(
                status = AppAccessStatus.NEEDS_PURPOSE,
                reason = "Tier 2 Intentional access — set a 2-second purpose & timebox (0 G)."
            )
        }

        // Tier 3: Dopamine Vault
        if (ctx.isDeepRaidActive) {
            return AppAccessDecision(
                status = AppAccessStatus.HARD_BLOCKED,
                reason = "Blocked during Deep Raid Focus Lock."
            )
        }
        if (ctx.isMorningBootActive) {
            return AppAccessDecision(
                status = AppAccessStatus.HARD_BLOCKED,
                reason = "Blocked during Morning Boot Sanctuary."
            )
        }
        if (ctx.isCurfewActive) {
            return AppAccessDecision(
                status = AppAccessStatus.HARD_BLOCKED,
                reason = "Night Shutdown Curfew active — Dopamine Vault sealed until wake-up."
            )
        }
        if (ctx.isGoldFrozen) {
            return AppAccessDecision(
                status = AppAccessStatus.HARD_BLOCKED,
                reason = "Vault frozen by Ibadah Qada Debt. Complete make-up prayers in Layer 0."
            )
        }
        if (ctx.inGoldDebt) {
            return AppAccessDecision(
                status = AppAccessStatus.HARD_BLOCKED,
                reason = "Vault frozen by Penalty Zone Gold Debt."
            )
        }
        if (liveSession != null) {
            return AppAccessDecision(
                status = AppAccessStatus.PASS_ACTIVE,
                reason = "Timed Dopamine Vault Pass active.",
                activeSession = liveSession
            )
        }

        return AppAccessDecision(
            status = AppAccessStatus.LOCKED_VAULT,
            reason = "Sealed in Dopamine Vault. Unlock a timed pass (${app.passCostGold} G) to enter."
        )
    }
}
