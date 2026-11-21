package in.blackship.app.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import in.blackship.app.data.remote.api.dto.AuthResponse
import in.blackship.app.data.remote.api.dto.UserDto
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed class AuthUiState {
    object Idle : AuthUiState()
    object OtpSent : AuthUiState()
    object Loading : AuthUiState()
    data class Authenticated(val user: UserDto) : AuthUiState()
    data class Error(val message: String) : AuthUiState()
}

class AuthViewModel : ViewModel() {
    private val _uiState = MutableStateFlow<AuthUiState>(AuthUiState.Idle)
    val uiState: StateFlow<AuthUiState> = _uiState.asStateFlow()

    var phoneNumber: String = ""
    var userName: String = ""
    var otpCode: String = ""

    fun sendOtp() {
        if (phoneNumber.length < 10) {
            _uiState.value = AuthUiState.Error("Please enter a valid 10-digit mobile number")
            return
        }
        viewModelScope.launch {
            _uiState.value = AuthUiState.Loading
            // Simulate network request
            _uiState.value = AuthUiState.OtpSent
        }
    }

    fun verifyOtp() {
        if (otpCode.length < 4) {
            _uiState.value = AuthUiState.Error("Please enter a valid OTP")
            return
        }
        viewModelScope.launch {
            _uiState.value = AuthUiState.Loading
            // Simulate success
            val dummyUser = UserDto(
                id = "usr_pune_dev",
                firebaseUid = "fb_pune_dev",
                phone = "+91$phoneNumber",
                name = userName.ifBlank { "Pune Commuter" },
                email = "commuter@pune.test",
                gender = "prefer_not_to_say",
                avgRating = 5.0f,
                totalRides = 0,
                totalSavingsInr = 0.0f,
                isActive = true,
                isVerified = true,
                createdAt = "2026-11-21T00:00:00Z"
            )
            _uiState.value = AuthUiState.Authenticated(dummyUser)
        }
    }

    fun resetState() {
        _uiState.value = AuthUiState.Idle
    }
}
