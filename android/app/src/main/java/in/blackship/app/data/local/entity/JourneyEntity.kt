package in.blackship.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cached_journeys")
data class JourneyEntity(
    @PrimaryKey val id: String,
    val pickupAddress: String?,
    val pickupLat: Double,
    val pickupLng: Double,
    val destinationAddress: String?,
    val destinationLat: Double,
    val destinationLng: Double,
    val vehicleCategory: String,
    val departureTime: String,
    val status: String
)
