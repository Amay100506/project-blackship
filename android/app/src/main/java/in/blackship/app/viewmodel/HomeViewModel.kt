package in.blackship.app.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import in.blackship.app.data.remote.api.dto.JourneyDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class HomeViewModel : ViewModel() {
    private val _isRadarActive = MutableStateFlow(false)
    val isRadarActive: StateFlow<Boolean> = _isRadarActive.asStateFlow()

    private val _corridorName = MutableStateFlow("Hinjewadi - Wakad Corridor")
    val corridorName: StateFlow<String> = _corridorName.asStateFlow()

    private val _activeJourneysCount = MutableStateFlow(4)
    val activeJourneysCount: StateFlow<Int> = _activeJourneysCount.asStateFlow()

    fun toggleRadar(enabled: Boolean) {
        _isRadarActive.value = enabled
    }

    fun setCorridor(name: String) {
        _corridorName.value = name
    }
}
