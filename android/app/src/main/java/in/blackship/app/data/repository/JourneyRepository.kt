package in.blackship.app.data.repository

import in.blackship.app.data.remote.api.ApiService
import in.blackship.app.data.remote.api.dto.CreateJourneyRequest
import in.blackship.app.data.remote.api.dto.JourneyDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class JourneyRepository(
    private val apiService: ApiService
) {
    suspend fun publishJourney(
        pickupAddress: String,
        pickupLat: Double,
        pickupLng: Double,
        destAddress: String,
        destLat: Double,
        destLng: Double,
        vehicleCategory: String,
        seatsAvailable: Int,
        departureTime: String,
        flexibleMinutes: Int
    ): Result<JourneyDto> = withContext(Dispatchers.IO) {
        runCatching {
            val req = CreateJourneyRequest(
                pickupAddress = pickupAddress,
                pickupLat = pickupLat,
                pickupLng = pickupLng,
                destinationAddress = destAddress,
                destinationLat = destLat,
                destinationLng = destLng,
                vehicleCategory = vehicleCategory,
                seatsAvailable = seatsAvailable,
                departureTime = departureTime,
                flexibleMinutes = flexibleMinutes
            )
            apiService.createJourney(req)
        }
    }

    suspend fun getMyJourneys(): Result<List<JourneyDto>> = withContext(Dispatchers.IO) {
        runCatching { apiService.listJourneys() }
    }

    suspend fun cancelJourney(journeyId: String): Result<JourneyDto> = withContext(Dispatchers.IO) {
        runCatching { apiService.cancelJourney(journeyId) }
    }
}
