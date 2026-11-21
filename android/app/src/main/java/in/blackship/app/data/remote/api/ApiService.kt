package in.blackship.app.data.remote.api

import in.blackship.app.data.remote.api.dto.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {

    // ─── Auth ─────────────────────────────────────────────────────────────────
    @POST("auth/send-otp")
    suspend fun sendOtp(@Body request: SendOtpRequest): Response<SendOtpResponse>

    @POST("auth/verify-otp")
    suspend fun verifyOtp(@Body request: VerifyOtpRequest): Response<AuthTokenResponse>

    @POST("auth/refresh")
    suspend fun refreshToken(@Body request: RefreshTokenRequest): Response<AuthTokenResponse>

    @DELETE("auth/logout")
    suspend fun logout(): Response<Unit>

    // ─── Users ────────────────────────────────────────────────────────────────
    @GET("users/me")
    suspend fun getMe(): Response<UserDto>

    @PATCH("users/me")
    suspend fun updateMe(@Body request: UpdateProfileRequest): Response<UserDto>

    @GET("users/{id}")
    suspend fun getUserById(@Path("id") userId: String): Response<UserDto>

    @DELETE("users/me")
    suspend fun deleteAccount(): Response<Unit>

    // ─── Journeys ─────────────────────────────────────────────────────────────
    @POST("journeys")
    suspend fun createJourney(@Body request: CreateJourneyRequest): Response<JourneyDto>

    @GET("journeys")
    suspend fun listJourneys(
        @Query("page") page: Int = 1,
        @Query("per_page") perPage: Int = 20,
        @Query("status") status: String? = null,
        @Query("lat") latitude: Double? = null,
        @Query("lng") longitude: Double? = null,
        @Query("radius_km") radiusKm: Double? = null
    ): Response<JourneyListResponse>

    @GET("journeys/{id}")
    suspend fun getJourney(@Path("id") journeyId: String): Response<JourneyDto>

    @PATCH("journeys/{id}")
    suspend fun updateJourney(
        @Path("id") journeyId: String,
        @Body request: UpdateJourneyRequest
    ): Response<JourneyDto>

    @DELETE("journeys/{id}")
    suspend fun cancelJourney(@Path("id") journeyId: String): Response<Unit>

    // ─── Matches ──────────────────────────────────────────────────────────────
    @GET("matches")
    suspend fun getMatchesForJourney(
        @Query("journey_id") journeyId: String,
        @Query("sort_by") sortBy: String = "score",
        @Query("min_score") minScore: Double? = null
    ): Response<MatchListResponse>

    @GET("matches/{id}")
    suspend fun getMatch(@Path("id") matchId: String): Response<MatchDto>

    @POST("matches/discover")
    suspend fun discoverMatches(@Body request: DiscoverRequest): Response<MatchListResponse>

    // ─── Groups ───────────────────────────────────────────────────────────────
    @POST("groups/{matchId}/request")
    suspend fun requestToJoin(@Path("matchId") matchId: String): Response<JoinRequestResponse>

    @POST("groups/{groupId}/accept/{requestId}")
    suspend fun acceptRequest(
        @Path("groupId") groupId: String,
        @Path("requestId") requestId: String
    ): Response<GroupDto>

    @POST("groups/{groupId}/decline/{requestId}")
    suspend fun declineRequest(
        @Path("groupId") groupId: String,
        @Path("requestId") requestId: String
    ): Response<Unit>

    @GET("groups/{groupId}")
    suspend fun getGroup(@Path("groupId") groupId: String): Response<GroupDto>

    @GET("groups/{groupId}/members")
    suspend fun getGroupMembers(@Path("groupId") groupId: String): Response<List<GroupMemberDto>>

    @DELETE("groups/{groupId}/leave")
    suspend fun leaveGroup(@Path("groupId") groupId: String): Response<Unit>

    // ─── Fare ─────────────────────────────────────────────────────────────────
    @GET("fare/{groupId}/estimate")
    suspend fun getFareEstimate(@Path("groupId") groupId: String): Response<FareEstimateDto>

    @POST("fare/{groupId}/settle")
    suspend fun settleFare(
        @Path("groupId") groupId: String,
        @Body request: FareSettlementRequest
    ): Response<FareEstimateDto>

    @GET("fare/{groupId}/breakdown")
    suspend fun getFareBreakdown(@Path("groupId") groupId: String): Response<FareEstimateDto>

    // ─── Chat ─────────────────────────────────────────────────────────────────
    @GET("chat/{groupId}/messages")
    suspend fun getMessages(
        @Path("groupId") groupId: String,
        @Query("page") page: Int = 1,
        @Query("per_page") perPage: Int = 50,
        @Query("before") before: String? = null
    ): Response<MessageListResponse>

    // ─── Safety ───────────────────────────────────────────────────────────────
    @POST("safety/reports")
    suspend fun reportUser(@Body request: ReportRequest): Response<Unit>

    @POST("safety/blocks/{userId}")
    suspend fun blockUser(@Path("userId") userId: String): Response<Unit>

    @DELETE("safety/blocks/{userId}")
    suspend fun unblockUser(@Path("userId") userId: String): Response<Unit>

    @POST("safety/ratings")
    suspend fun rateUser(@Body request: RatingRequest): Response<Unit>

    @POST("safety/sos")
    suspend fun sendSos(@Body request: SosRequest): Response<Unit>

    // ─── Savings ──────────────────────────────────────────────────────────────
    @GET("savings/summary")
    suspend fun getSavingsSummary(): Response<SavingsSummaryDto>

    @GET("savings/history")
    suspend fun getSavingsHistory(
        @Query("period") period: String = "month",
        @Query("months") months: Int = 6
    ): Response<SavingsHistoryResponse>
}
