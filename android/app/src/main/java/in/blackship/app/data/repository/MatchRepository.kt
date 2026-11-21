package in.blackship.app.data.repository

import in.blackship.app.data.remote.api.ApiService
import in.blackship.app.data.remote.api.dto.DiscoverRequest
import in.blackship.app.data.remote.api.dto.MatchDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class MatchRepository(
    private val apiService: ApiService
) {
    suspend fun getMatchesForJourney(journeyId: String): Result<List<MatchDto>> = withContext(Dispatchers.IO) {
        runCatching { apiService.getMatches(journeyId) }
    }

    suspend fun triggerRideRadar(journeyId: String): Result<List<MatchDto>> = withContext(Dispatchers.IO) {
        runCatching {
            apiService.discoverMatches(DiscoverRequest(journeyId = journeyId))
        }
    }

    suspend fun getMatchDetail(matchId: String): Result<MatchDto> = withContext(Dispatchers.IO) {
        runCatching { apiService.getMatchById(matchId) }
    }
}
