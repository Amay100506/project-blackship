package in.blackship.app.data.local.dao

import androidx.room.*
import in.blackship.app.data.local.entity.JourneyEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface JourneyDao {
    @Query("SELECT * FROM cached_journeys ORDER BY departureTime DESC")
    fun getAllJourneys(): Flow<List<JourneyEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertJourneys(journeys: List<JourneyEntity>)

    @Query("DELETE FROM cached_journeys")
    suspend fun clearJourneys()
}
