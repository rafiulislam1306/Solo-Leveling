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

@Dao
interface ManagedAppDao {
    @Query("SELECT * FROM managed_apps ORDER BY appName ASC")
    fun getAllManagedAppsFlow(): Flow<List<ManagedAppEntity>>

    @Query("SELECT * FROM managed_apps ORDER BY appName ASC")
    suspend fun getAllManagedAppsDirect(): List<ManagedAppEntity>

    @Query("SELECT * FROM managed_apps WHERE packageName = :packageName LIMIT 1")
    suspend fun getManagedApp(packageName: String): ManagedAppEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(apps: List<ManagedAppEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(app: ManagedAppEntity)
}

@Dao
interface ActiveAppSessionDao {
    @Query("SELECT * FROM active_app_sessions ORDER BY expiresAtMs ASC")
    fun getActiveSessionsFlow(): Flow<List<ActiveAppSessionEntity>>

    @Query("SELECT * FROM active_app_sessions WHERE expiresAtMs > :nowMs")
    suspend fun getLiveSessionsDirect(nowMs: Long): List<ActiveAppSessionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSession(session: ActiveAppSessionEntity)

    @Query("DELETE FROM active_app_sessions WHERE id = :id")
    suspend fun deleteSession(id: String)

    @Query("DELETE FROM active_app_sessions WHERE expiresAtMs <= :nowMs")
    suspend fun purgeExpiredSessions(nowMs: Long)
}

@Dao
interface SleepSessionDao {
    @Query("SELECT * FROM sleep_sessions WHERE date = :date LIMIT 1")
    fun getSleepForDateFlow(date: String): Flow<SleepSessionEntity?>

    @Query("SELECT * FROM sleep_sessions WHERE date = :date LIMIT 1")
    suspend fun getSleepForDateDirect(date: String): SleepSessionEntity?

    @Query("SELECT * FROM sleep_sessions ORDER BY date DESC LIMIT 14")
    fun getRecentSleepSessionsFlow(): Flow<List<SleepSessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(session: SleepSessionEntity)
}

@Dao
interface OsRuntimeStateDao {
    @Query("SELECT * FROM os_runtime_state WHERE id = 1 LIMIT 1")
    fun getRuntimeStateFlow(): Flow<OsRuntimeStateEntity?>

    @Query("SELECT * FROM os_runtime_state WHERE id = 1 LIMIT 1")
    suspend fun getRuntimeStateDirect(): OsRuntimeStateEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(state: OsRuntimeStateEntity)
}

@Dao
interface AdaptiveCoachDao {
    @Query("SELECT * FROM adaptive_coach_state WHERE id = 1 LIMIT 1")
    fun getCoachStateFlow(): Flow<AdaptiveCoachEntity?>

    @Query("SELECT * FROM adaptive_coach_state WHERE id = 1 LIMIT 1")
    suspend fun getCoachStateDirect(): AdaptiveCoachEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(state: AdaptiveCoachEntity)
}

@Dao
interface ProjectDao {
    @Query("SELECT * FROM projects ORDER BY id DESC")
    fun getAllProjectsFlow(): Flow<List<ProjectEntity>>

    @Query("SELECT * FROM projects ORDER BY id DESC")
    suspend fun getAllProjectsDirect(): List<ProjectEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProject(project: ProjectEntity): Long

    @Update
    suspend fun updateProject(project: ProjectEntity)

    @Delete
    suspend fun deleteProject(project: ProjectEntity)
}

@Dao
interface ProjectMilestoneDao {
    @Query("SELECT * FROM project_milestones ORDER BY sortOrder ASC, id ASC")
    fun getAllMilestonesFlow(): Flow<List<ProjectMilestoneEntity>>

    @Query("SELECT * FROM project_milestones WHERE projectId = :projectId ORDER BY sortOrder ASC, id ASC")
    suspend fun getMilestonesForProjectDirect(projectId: Int): List<ProjectMilestoneEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMilestone(milestone: ProjectMilestoneEntity): Long

    @Update
    suspend fun updateMilestone(milestone: ProjectMilestoneEntity)

    @Delete
    suspend fun deleteMilestone(milestone: ProjectMilestoneEntity)

    @Query("DELETE FROM project_milestones WHERE projectId = :projectId")
    suspend fun deleteMilestonesForProject(projectId: Int)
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
        SystemHistoryEntity::class,
        ManagedAppEntity::class,
        ActiveAppSessionEntity::class,
        SleepSessionEntity::class,
        OsRuntimeStateEntity::class,
        AdaptiveCoachEntity::class,
        ProjectEntity::class,
        ProjectMilestoneEntity::class
    ],
    version = 5,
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
    abstract fun managedAppDao(): ManagedAppDao
    abstract fun activeAppSessionDao(): ActiveAppSessionDao
    abstract fun sleepSessionDao(): SleepSessionDao
    abstract fun osRuntimeStateDao(): OsRuntimeStateDao
    abstract fun adaptiveCoachDao(): AdaptiveCoachDao
    abstract fun projectDao(): ProjectDao
    abstract fun projectMilestoneDao(): ProjectMilestoneDao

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

