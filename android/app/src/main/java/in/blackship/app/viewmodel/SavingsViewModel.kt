package in.blackship.app.viewmodel

import androidx.lifecycle.ViewModel
import in.blackship.app.ui.screens.TripSavingRecord
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class SavingsSummary(
    val totalSavingsInr: Float,
    val totalRides: Int,
    val co2OffsetKg: Float
)

class SavingsViewModel : ViewModel() {
    private val _summary = MutableStateFlow(
        SavingsSummary(
            totalSavingsInr = 3420f,
            totalRides = 38,
            co2OffsetKg = 41.2f
        )
    )
    val summary: StateFlow<SavingsSummary> = _summary.asStateFlow()

    private val _history = MutableStateFlow(
        listOf(
            TripSavingRecord("Wakad ➔ Hinjewadi Phase 1", "Today, 09:30 AM", 145f, "Cab Share"),
            TripSavingRecord("Hinjewadi Phase 1 ➔ Wakad", "Yesterday, 06:45 PM", 120f, "Auto Share"),
            TripSavingRecord("Wakad Bridge ➔ Baner", "20 Nov, 08:50 AM", 80f, "Bike Pool"),
            TripSavingRecord("Baner ➔ Wakad", "19 Nov, 07:15 PM", 95f, "Auto Share")
        )
    )
    val history: StateFlow<List<TripSavingRecord>> = _history.asStateFlow()
}
