package in.blackship.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import in.blackship.app.data.local.dao.JourneyDao
import in.blackship.app.data.local.dao.MessageDao
import in.blackship.app.data.local.dao.UserDao
import in.blackship.app.data.local.entity.JourneyEntity
import in.blackship.app.data.local.entity.MessageEntity
import in.blackship.app.data.local.entity.UserEntity

@Database(
    entities = [
        UserEntity::class,
        JourneyEntity::class,
        MessageEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class BlackShipDatabase : RoomDatabase() {
    abstract fun userDao(): UserDao
    abstract fun journeyDao(): JourneyDao
    abstract fun messageDao(): MessageDao

    companion object {
        @Volatile
        private var INSTANCE: BlackShipDatabase? = null

        fun getDatabase(context: Context): BlackShipDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    BlackShipDatabase::class.java,
                    "blackship_local.db"
                ).fallbackToDestructiveMigration().build()
                INSTANCE = instance
                instance
            }
        }
    }
}
