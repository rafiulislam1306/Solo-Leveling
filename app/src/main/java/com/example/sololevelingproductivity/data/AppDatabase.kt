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
    @Query("SELECT * FROM rewards ORDER BY id DESC")
    fun getAllRewards(): Flow<List<RewardEntity>>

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

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(ibadah: IbadahEntity)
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

@Database(entities = [CharacterStatsEntity::class, QuestEntity::class, RewardEntity::class, IbadahEntity::class], version = 2, exportSchema = false)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun characterStatsDao(): CharacterStatsDao
    abstract fun questDao(): QuestDao
    abstract fun rewardDao(): RewardDao
    abstract fun ibadahDao(): IbadahDao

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
