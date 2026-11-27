package com.example.sololevelingproductivity.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters
import androidx.room.Update
import com.example.sololevelingproductivity.config.QuestDifficulty
import com.example.sololevelingproductivity.config.StatType
import kotlinx.coroutines.flow.Flow

@Dao
interface CharacterStatsDao {
    @Query("SELECT * FROM character_stats WHERE id = 1 LIMIT 1")
    fun getStatsFlow(): Flow<CharacterStatsEntity?>

    @Query("SELECT * FROM character_stats WHERE id = 1 LIMIT 1")
    suspend fun getStatsDirect(): CharacterStatsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(stats: CharacterStatsEntity)
}

@Dao
interface QuestDao {
    @Query("SELECT * FROM quests ORDER BY id DESC")
    fun getAllQuests(): Flow<List<QuestEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertQuest(quest: QuestEntity)

    @Update
    suspend fun updateQuest(quest: QuestEntity)

    @Delete
    suspend fun deleteQuest(quest: QuestEntity)

    @Query("UPDATE quests SET currentValue = 0, isCompleted = 0")
    suspend fun resetAllDailyQuests()
}

@Dao
interface RewardDao {
    @Query("SELECT * FROM rewards ORDER BY id ASC")
    fun getAllRewards(): Flow<List<RewardEntity>>

    @Query("SELECT * FROM rewards ORDER BY id ASC")
    suspend fun getAllRewardsDirect(): List<RewardEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReward(reward: RewardEntity)

    @Update
    suspend fun updateReward(reward: RewardEntity)

    @Delete
    suspend fun deleteReward(reward: RewardEntity)
}

@Dao
interface IbadahDao {
    @Query("SELECT * FROM ibadah_tracking WHERE date = :date LIMIT 1")
    fun getIbadahForDateFlow(date: String): Flow<IbadahEntity?>

    @Query("SELECT * FROM ibadah_tracking WHERE date = :date LIMIT 1")
    suspend fun getIbadahForDate(date: String): IbadahEntity?

    @Query("SELECT * FROM ibadah_tracking WHERE date < :todayDate AND evaluated = 0 ORDER BY date ASC")
    suspend fun getUnevaluatedPastIbadah(todayDate: String): List<IbadahEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(ibadah: IbadahEntity)
}

@Dao
interface HunterProfileDao {
    @Query("SELECT * FROM hunter_profile WHERE id = 1 LIMIT 1")
    fun getProfileFlow(): Flow<HunterProfileEntity?>

    @Query("SELECT * FROM hunter_profile WHERE id = 1 LIMIT 1")
    suspend fun getProfileDirect(): HunterProfileEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(profile: HunterProfileEntity)
}

@Dao
interface DailyCoreDao {
    @Query("SELECT * FROM daily_core_quests WHERE date = :date LIMIT 1")
    fun getDailyCoreFlow(date: String): Flow<DailyCoreEntity?>

    @Query("SELECT * FROM daily_core_quests WHERE date = :date LIMIT 1")
    suspend fun getDailyCoreDirect(date: String): DailyCoreEntity?

    @Query("SELECT * FROM daily_core_quests WHERE date < :todayDate AND evaluated = 0 ORDER BY date ASC")
    suspend fun getUnevaluatedPastDailyCore(todayDate: String): List<DailyCoreEntity>

    @Query("SELECT * FROM daily_core_quests WHERE date < :todayDate ORDER BY date DESC LIMIT 1")
    suspend fun getMostRecentPastDailyCore(todayDate: String): DailyCoreEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(record: DailyCoreEntity)
}

@Dao
interface PenaltyZoneDao {
    @Query("SELECT * FROM penalty_zone WHERE id = 1 LIMIT 1")
    fun getPenaltyZoneFlow(): Flow<PenaltyZoneEntity?>

    @Query("SELECT * FROM penalty_zone WHERE id = 1 LIMIT 1")
    suspend fun getPenaltyZoneDirect(): PenaltyZoneEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(penaltyZone: PenaltyZoneEntity)
}

@Dao
interface BiomarkerDao {
    @Query("SELECT * FROM biomarkers WHERE id = 1 LIMIT 1")
    fun getBiomarkerFlow(): Flow<BiomarkerEntity?>

    @Query("SELECT * FROM biomarkers WHERE id = 1 LIMIT 1")
    suspend fun getBiomarkerDirect(): BiomarkerEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(biomarkers: BiomarkerEntity)
}

@Dao
interface SystemHistoryDao {
    @Query("SELECT * FROM system_history ORDER BY timestamp DESC LIMIT 50")
    fun getHistoryFlow(): Flow<List<SystemHistoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEvent(event: SystemHistoryEntity)
}

class Converters {
    @TypeConverter
    fun fromDifficulty(value: QuestDifficulty): String = value.name

    @TypeConverter
    fun toDifficulty(value: String): QuestDifficulty = QuestDifficulty.valueOf(value)

    @TypeConverter
    fun fromStatType(value: StatType): String = value.name

    @TypeConverter
    fun toStatType(value: String): StatType = StatType.valueOf(value)
}

@Database(
    entities = [
        CharacterStatsEntity::class,
        QuestEntity::class,
        RewardEntity::class,
        IbadahEntity::class,
        HunterProfileEntity::class,
        DailyCoreEntity::class,
        PenaltyZoneEntity::class,
        BiomarkerEntity::class,
        SystemHistoryEntity::class
    ],
    version = 3,
    exportSchema = false
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun characterStatsDao(): CharacterStatsDao
    abstract fun questDao(): QuestDao
    abstract fun rewardDao(): RewardDao
    abstract fun ibadahDao(): IbadahDao
    abstract fun hunterProfileDao(): HunterProfileDao
    abstract fun dailyCoreDao(): DailyCoreDao
    abstract fun penaltyZoneDao(): PenaltyZoneDao
    abstract fun biomarkerDao(): BiomarkerDao
    abstract fun systemHistoryDao(): SystemHistoryDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getDatabase(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "sololeveling_database"
                )
                    .fallbackToDestructiveMigration()
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
