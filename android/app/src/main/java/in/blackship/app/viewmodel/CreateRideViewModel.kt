package in.blackship.app.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import in.blackship.app.data.remote.api.dto.CreateJourneyRequest
import in.blackship.app.data.remote.api.dto.JourneyDto
import in.blackship.app.ui.components.VehicleCategory
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed class CreateRideUiState {
    object Idle : CreateRideUiState()
    object Submitting : CreateRideUiState()
    data class Success(val journeyId: String) : CreateRideUiState()
    data class Error(val message: String) : CreateRideUiState()
}

class CreateRideViewModel : ViewModel() {
    private val _uiState = MutableStateFlow<CreateRideUiState>(CreateRideUiState.Idle)
    val uiState: StateFlow<CreateRideUiState> = _uiState.asStateFlow()

    var pickupAddress: String = "Wakad Bridge, Pune"
    var pickupLat: Double = 18.5987
    var pickupLng: Double = 73.7634

    var destinationAddress: String = "Hinjewadi Phase 1, Pune"
    var destinationLat: Double = 18.5913
    var destinationLng: Double = 73.7389

    var selectedVehicle: VehicleCategory = VehicleCategory.CAB
    var seatsAvailable: Int = 2
    var flexibleMinutes: Int = 15

    fun publishJourney() {
        viewModelScope.launch {
            _uiState.value = CreateRideUiState.Submitting
            // Mock journey publication ID
            val newJourneyId = "jrn_${System.currentTimeMillis()}"
            _uiState.value = CreateRideUiState.Success(newJourneyId)
        }
    }

    fun resetState() {
        _uiState.value = CreateRideUiState.Idle
    }
}
