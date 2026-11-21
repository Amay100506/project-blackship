package in.blackship.app.data.remote.api.dto

import com.squareup.moshi.Json
import com.squareup.moshi.JsonClass

// ─── Auth DTOs ───────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class SendOtpRequest(
    @Json(name = "phone") val phone: String
)

@JsonClass(generateAdapter = true)
data class SendOtpResponse(
    @Json(name = "message") val message: String,
    @Json(name = "expires_in") val expiresIn: Int
)

@JsonClass(generateAdapter = true)
data class VerifyOtpRequest(
    @Json(name = "firebase_token") val firebaseToken: String
)

@JsonClass(generateAdapter = true)
data class AuthTokenResponse(
    @Json(name = "access_token") val accessToken: String,
    @Json(name = "refresh_token") val refreshToken: String,
    @Json(name = "token_type") val tokenType: String,
    @Json(name = "user") val user: UserDto
)

@JsonClass(generateAdapter = true)
data class RefreshTokenRequest(
    @Json(name = "refresh_token") val refreshToken: String
)

// ─── User DTOs ────────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class UserDto(
    @Json(name = "id") val id: String,
    @Json(name = "phone") val phone: String,
    @Json(name = "name") val name: String?,
    @Json(name = "avatar_url") val avatarUrl: String?,
    @Json(name = "rating") val rating: Double,
    @Json(name = "total_trips") val totalTrips: Int,
    @Json(name = "total_savings") val totalSavings: Double,
    @Json(name = "is_verified") val isVerified: Boolean,
    @Json(name = "preferred_vehicle") val preferredVehicle: String?,
    @Json(name = "member_since") val memberSince: String,
    @Json(name = "trust_score") val trustScore: Int
)

@JsonClass(generateAdapter = true)
data class UpdateProfileRequest(
    @Json(name = "name") val name: String?,
    @Json(name = "avatar_url") val avatarUrl: String?,
    @Json(name = "preferred_vehicle") val preferredVehicle: String?
)

// ─── Location DTOs ────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class LocationDto(
    @Json(name = "latitude") val latitude: Double,
    @Json(name = "longitude") val longitude: Double,
    @Json(name = "address") val address: String? = null
)

// ─── Journey DTOs ─────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class CreateJourneyRequest(
    @Json(name = "pickup_location") val pickupLocation: LocationDto,
    @Json(name = "destination_location") val destinationLocation: LocationDto,
    @Json(name = "earliest_departure") val earliestDeparture: String,
    @Json(name = "latest_departure") val latestDeparture: String,
    @Json(name = "vehicle_preference") val vehiclePreference: String,
    @Json(name = "seats_available") val seatsAvailable: Int,
    @Json(name = "is_recurring") val isRecurring: Boolean = false
)

@JsonClass(generateAdapter = true)
data class JourneyDto(
    @Json(name = "id") val id: String,
    @Json(name = "user_id") val userId: String,
    @Json(name = "user") val user: UserDto?,
    @Json(name = "pickup_location") val pickupLocation: LocationDto,
    @Json(name = "destination_location") val destinationLocation: LocationDto,
    @Json(name = "earliest_departure") val earliestDeparture: String,
    @Json(name = "latest_departure") val latestDeparture: String,
    @Json(name = "vehicle_preference") val vehiclePreference: String,
    @Json(name = "seats_available") val seatsAvailable: Int,
    @Json(name = "status") val status: String,
    @Json(name = "created_at") val createdAt: String,
    @Json(name = "estimated_fare") val estimatedFare: Double?,
    @Json(name = "distance_km") val distanceKm: Double?
)

@JsonClass(generateAdapter = true)
data class JourneyListResponse(
    @Json(name = "journeys") val journeys: List<JourneyDto>,
    @Json(name = "total") val total: Int,
    @Json(name = "page") val page: Int,
    @Json(name = "per_page") val perPage: Int
)

@JsonClass(generateAdapter = true)
data class UpdateJourneyRequest(
    @Json(name = "earliest_departure") val earliestDeparture: String? = null,
    @Json(name = "latest_departure") val latestDeparture: String? = null,
    @Json(name = "seats_available") val seatsAvailable: Int? = null,
    @Json(name = "status") val status: String? = null
)

// ─── Match DTOs ───────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class MatchDto(
    @Json(name = "id") val id: String,
    @Json(name = "journey_a_id") val journeyAId: String,
    @Json(name = "journey_b_id") val journeyBId: String,
    @Json(name = "other_user") val otherUser: UserDto,
    @Json(name = "other_journey") val otherJourney: JourneyDto,
    @Json(name = "total_score") val totalScore: Double,
    @Json(name = "pickup_score") val pickupScore: Double,
    @Json(name = "destination_score") val destinationScore: Double,
    @Json(name = "time_score") val timeScore: Double,
    @Json(name = "vehicle_score") val vehicleScore: Double,
    @Json(name = "trust_score") val trustScore: Double,
    @Json(name = "shared_distance_km") val sharedDistanceKm: Double,
    @Json(name = "overlap_pct") val overlapPct: Double,
    @Json(name = "detour_minutes_a") val detourMinutesA: Int,
    @Json(name = "estimated_savings_a") val estimatedSavingsA: Double,
    @Json(name = "per_person_fare") val perPersonFare: Double,
    @Json(name = "status") val status: String,
    @Json(name = "created_at") val createdAt: String
)

@JsonClass(generateAdapter = true)
data class MatchListResponse(
    @Json(name = "matches") val matches: List<MatchDto>,
    @Json(name = "total") val total: Int
)

@JsonClass(generateAdapter = true)
data class DiscoverRequest(
    @Json(name = "pickup_latitude") val pickupLatitude: Double,
    @Json(name = "pickup_longitude") val pickupLongitude: Double,
    @Json(name = "destination_latitude") val destinationLatitude: Double,
    @Json(name = "destination_longitude") val destinationLongitude: Double,
    @Json(name = "vehicle_preference") val vehiclePreference: String? = null,
    @Json(name = "radius_km") val radiusKm: Double = 2.0
)

// ─── Group DTOs ───────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class GroupDto(
    @Json(name = "id") val id: String,
    @Json(name = "match_id") val matchId: String,
    @Json(name = "status") val status: String,
    @Json(name = "members") val members: List<GroupMemberDto>,
    @Json(name = "vehicle_type") val vehicleType: String,
    @Json(name = "total_fare") val totalFare: Double?,
    @Json(name = "per_person_fare") val perPersonFare: Double?,
    @Json(name = "created_at") val createdAt: String,
    @Json(name = "trip_started_at") val tripStartedAt: String?,
    @Json(name = "trip_completed_at") val tripCompletedAt: String?
)

@JsonClass(generateAdapter = true)
data class GroupMemberDto(
    @Json(name = "user") val user: UserDto,
    @Json(name = "role") val role: String,
    @Json(name = "status") val status: String,
    @Json(name = "joined_at") val joinedAt: String?
)

@JsonClass(generateAdapter = true)
data class JoinRequestResponse(
    @Json(name = "request_id") val requestId: String,
    @Json(name = "group_id") val groupId: String,
    @Json(name = "status") val status: String
)

// ─── Fare DTOs ────────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class FareEstimateDto(
    @Json(name = "total_fare") val totalFare: Double,
    @Json(name = "per_person_fare") val perPersonFare: Double,
    @Json(name = "distance_km") val distanceKm: Double,
    @Json(name = "duration_minutes") val durationMinutes: Int,
    @Json(name = "vehicle_type") val vehicleType: String,
    @Json(name = "breakdown") val breakdown: List<FareBreakdownItemDto>,
    @Json(name = "savings_estimate") val savingsEstimate: Double
)

@JsonClass(generateAdapter = true)
data class FareBreakdownItemDto(
    @Json(name = "user_id") val userId: String,
    @Json(name = "user_name") val userName: String,
    @Json(name = "amount") val amount: Double,
    @Json(name = "distance_weight") val distanceWeight: Double
)

@JsonClass(generateAdapter = true)
data class FareSettlementRequest(
    @Json(name = "actual_fare") val actualFare: Double,
    @Json(name = "vehicle_type") val vehicleType: String
)

// ─── Chat DTOs ────────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class MessageDto(
    @Json(name = "id") val id: String,
    @Json(name = "group_id") val groupId: String,
    @Json(name = "sender_id") val senderId: String,
    @Json(name = "sender") val sender: UserDto?,
    @Json(name = "content") val content: String,
    @Json(name = "type") val type: String,
    @Json(name = "created_at") val createdAt: String,
    @Json(name = "is_read") val isRead: Boolean = false
)

@JsonClass(generateAdapter = true)
data class MessageListResponse(
    @Json(name = "messages") val messages: List<MessageDto>,
    @Json(name = "total") val total: Int,
    @Json(name = "has_more") val hasMore: Boolean
)

// ─── Savings DTOs ─────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class SavingsSummaryDto(
    @Json(name = "total_savings") val totalSavings: Double,
    @Json(name = "total_trips") val totalTrips: Int,
    @Json(name = "avg_saving_per_trip") val avgSavingPerTrip: Double,
    @Json(name = "co2_saved_kg") val co2SavedKg: Double,
    @Json(name = "this_month_savings") val thisMonthSavings: Double,
    @Json(name = "this_month_trips") val thisMonthTrips: Int
)

@JsonClass(generateAdapter = true)
data class SavingsHistoryItemDto(
    @Json(name = "date") val date: String,
    @Json(name = "savings") val savings: Double,
    @Json(name = "trips") val trips: Int
)

@JsonClass(generateAdapter = true)
data class SavingsHistoryResponse(
    @Json(name = "history") val history: List<SavingsHistoryItemDto>,
    @Json(name = "period") val period: String
)

// ─── Safety DTOs ─────────────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class ReportRequest(
    @Json(name = "reported_user_id") val reportedUserId: String,
    @Json(name = "reason") val reason: String,
    @Json(name = "description") val description: String? = null
)

@JsonClass(generateAdapter = true)
data class RatingRequest(
    @Json(name = "rated_user_id") val ratedUserId: String,
    @Json(name = "group_id") val groupId: String,
    @Json(name = "score") val score: Int,
    @Json(name = "comment") val comment: String? = null
)

@JsonClass(generateAdapter = true)
data class SosRequest(
    @Json(name = "latitude") val latitude: Double,
    @Json(name = "longitude") val longitude: Double,
    @Json(name = "group_id") val groupId: String? = null
)

// ─── WebSocket Event DTOs ─────────────────────────────────────────────────────

@JsonClass(generateAdapter = true)
data class WsEventDto(
    @Json(name = "type") val type: String,
    @Json(name = "data") val data: Map<String, Any?>
)

@JsonClass(generateAdapter = true)
data class WsLocationUpdateDto(
    @Json(name = "user_id") val userId: String,
    @Json(name = "latitude") val latitude: Double,
    @Json(name = "longitude") val longitude: Double,
    @Json(name = "timestamp") val timestamp: String
)
