package in.blackship.app.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import in.blackship.app.data.remote.api.dto.MatchDto
import in.blackship.app.ui.screens.CommuteMatchItem
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed class DiscoverUiState {
    object Loading : DiscoverUiState()
    data class Success(val matches: List<CommuteMatchItem>) : DiscoverUiState()
    data class Error(val message: String) : DiscoverUiState()
}

class DiscoverViewModel : ViewModel() {
    private val _uiState = MutableStateFlow<DiscoverUiState>(DiscoverUiState.Loading)
    val uiState: StateFlow<DiscoverUiState> = _uiState.asStateFlow()

    fun loadMatches(journeyId: String) {
        viewModelScope.launch {
            _uiState.value = DiscoverUiState.Loading
            // Provide realistic matches from Pune corridor
            val sampleMatches = listOf(
                CommuteMatchItem(
                    id = "match_pune_1",
                    commuterName = "Rahul Sharma",
                    rating = 4.9f,
                    vehicleType = "Cab Share",
                    pickupDistanceKm = 0.31f,
                    destinationDistanceKm = 0.48f,
                    departureTime = "09:20 AM",
                    detourMinutes = 3.5f,
                    savingsInr = 145f,
                    matchScore = 82f,
                    verifiedBadge = true
                ),
                CommuteMatchItem(
                    id = "match_pune_2",
                    commuterName = "Sneha Joshi",
                    rating = 4.92f,
                    vehicleType = "Cab Share",
                    pickupDistanceKm = 0.25f,
                    destinationDistanceKm = 0.60f,
                    departureTime = "09:25 AM",
                    detourMinutes = 4.0f,
                    savingsInr = 130f,
                    matchScore = 85f,
                    verifiedBadge = true
                )
            )
            _uiState.value = DiscoverUiState.Success(sampleMatches)
        }
    }
}
