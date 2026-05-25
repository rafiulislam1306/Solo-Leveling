package com.example.sololevelingproductivity.data

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType

@Entity(tableName = "character_stats")
data class CharacterStatsEntity(
    @PrimaryKey val id: Int = 1, // Single row entity
    val level: Int,
    val xp: Int,
    val gold: Int,
    val str: Int,
    val vit: Int,
    val agi: Int,
    val intel: Int, // 'int' is a Kotlin/Java reserved keyword, so we use 'intel'
    val sen: Int,
    val equippedTitle: String,
    val ibadahDebt: Int = 0,
    val isGoldFrozen: Boolean = false
)

@Entity(tableName = "ibadah_tracking")
data class IbadahEntity(
    @PrimaryKey val date: String, // YYYY-MM-DD
    val fajrCompleted: Boolean,
    val dhuhrCompleted: Boolean,
    val asrCompleted: Boolean,
    val maghribCompleted: Boolean,
    val ishaCompleted: Boolean,
    val qadaRequired: Int // Number of missed prayers needing make-up
)

@Entity(tableName = "quests")
data class QuestEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val name: String,
    val difficulty: QuestDifficulty,
    val isCounter: Boolean, // true = counter (e.g. 0/100), false = checkbox
    val targetValue: Int, // e.g. 100
    val currentValue: Int, // progress, e.g. 0
    val associatedStat: StatType,
    val isCompleted: Boolean,
    val lastCompletedTimestamp: Long // Milliseconds to handle daily resets
)

@Entity(tableName = "rewards")
data class RewardEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val name: String,
    val goldCost: Int,
    val purchaseCount: Int
)
