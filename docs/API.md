# Black Ship — API Documentation

## Base URL

| Environment | URL |
|-------------|-----|
| Local (via Nginx) | `http://localhost/api/v1` |
| Local (direct) | `http://localhost:8000/api/v1` |
| Production | `https://api.blackship.in/api/v1` |

Interactive docs: `GET /docs` (Swagger UI) · `GET /redoc` (ReDoc)

---

## Authentication

All protected endpoints require a Firebase ID token in the `Authorization` header:

```
Authorization: Bearer <firebase_id_token>
```

Obtain the token by verifying the OTP with the Firebase client SDK on Android.
The token expires after **1 hour**; refresh it with `FirebaseUser.getIdToken(forceRefresh: true)`.

---

## Endpoints

### Auth

#### `POST /auth/verify-token`
Exchange a Firebase ID token for a Black Ship session (creates user if first login).

**Request**
```json
{
  "firebase_token": "eyJhbGci..."
}
```

**Response `200`**
```json
{
  "user": {
    "id": "usr_01HXZ9",
    "phone": "+919876543210",
    "name": "Anjali Desai",
    "gender": "female",
    "rating": 4.8,
    "created_at": "2024-01-15T09:00:00Z"
  },
  "is_new_user": false
}
```

---

### Users

#### `GET /users/me`
Get the authenticated user's profile.

**Response `200`**
```json
{
  "id": "usr_01HXZ9",
  "phone": "+919876543210",
  "name": "Anjali Desai",
  "gender": "female",
  "home_address": "Hinjewadi Phase 1, Pune",
  "work_address": "Shivajinagar, Pune",
  "rating": 4.8,
  "total_rides": 42,
  "total_savings_inr": 3150.0,
  "is_verified": true,
  "created_at": "2024-01-15T09:00:00Z"
}
```

#### `PATCH /users/me`
Update profile fields.

**Request**
```json
{
  "name": "Anjali D.",
  "home_address": "Kothrud, Pune",
  "gender_preference": "female_only"
}
```

**Response `200`** — updated user object (same schema as `GET /users/me`).

#### `GET /users/{user_id}`
Get a public profile (limited fields).

**Response `200`**
```json
{
  "id": "usr_01HXZ9",
  "name": "Anjali D.",
  "gender": "female",
  "rating": 4.8,
  "total_rides": 42
}
```

#### `DELETE /users/me`
Delete account and all associated data (irreversible).

**Response `204`** — no content.

---

### Journeys

#### `POST /journeys`
Create a new journey (commute post).

**Request**
```json
{
  "pickup_lat": 18.5912,
  "pickup_lng": 73.7389,
  "pickup_address": "Hinjewadi Phase 1",
  "destination_lat": 18.5308,
  "destination_lng": 73.8475,
  "destination_address": "Shivajinagar",
  "departure_time": "2024-06-10T08:30:00+05:30",
  "vehicle_preference": "auto",
  "gender_preference": "any",
  "max_riders": 3,
  "notes": "Near Infosys gate 1"
}
```

**Response `201`**
```json
{
  "id": "jrn_02ABC",
  "status": "searching",
  "pickup_address": "Hinjewadi Phase 1",
  "destination_address": "Shivajinagar",
  "departure_time": "2024-06-10T08:30:00+05:30",
  "vehicle_preference": "auto",
  "gender_preference": "any",
  "max_riders": 3,
  "created_at": "2024-06-10T07:00:00Z"
}
```

#### `GET /journeys`
List my journeys. Query params: `status` (searching|matched|completed|cancelled), `limit`, `offset`.

**Response `200`**
```json
{
  "items": [ { /* journey object */ } ],
  "total": 15,
  "limit": 20,
  "offset": 0
}
```

#### `GET /journeys/{journey_id}`
Get journey details including matched group if any.

#### `PATCH /journeys/{journey_id}`
Update a journey (only before matching). Accepts same fields as `POST /journeys`.

#### `DELETE /journeys/{journey_id}`
Cancel a journey. Sets status to `cancelled`.

---

### Matches

#### `GET /matches?journey_id={journey_id}`
Get computed matches for a journey.

**Response `200`**
```json
{
  "journey_id": "jrn_02ABC",
  "matches": [
    {
      "id": "mtch_03XYZ",
      "other_journey_id": "jrn_05DEF",
      "other_user": {
        "id": "usr_04GHI",
        "name": "Rahul M.",
        "gender": "male",
        "rating": 4.6
      },
      "score": 82,
      "pickup_distance_m": 320,
      "destination_distance_m": 480,
      "route_overlap_pct": 74,
      "time_gap_minutes": 7,
      "estimated_fare_per_person_inr": 65.0
    }
  ]
}
```

#### `POST /matches/discover`
Trigger an immediate match discovery for a journey (usually handled by worker).

**Request**
```json
{ "journey_id": "jrn_02ABC" }
```

**Response `202`**
```json
{ "message": "Match discovery queued", "journey_id": "jrn_02ABC" }
```

---

### Groups

#### `POST /groups/{match_id}/request`
Send a ride request to a matched journey's owner.

**Response `201`**
```json
{
  "group_id": "grp_06MNO",
  "status": "pending",
  "initiator_journey_id": "jrn_02ABC",
  "target_journey_id": "jrn_05DEF"
}
```

#### `POST /groups/{group_id}/accept`
Accept a pending ride request (target user only).

**Response `200`**
```json
{ "group_id": "grp_06MNO", "status": "active" }
```

#### `POST /groups/{group_id}/decline`
Decline a pending ride request.

**Response `200`**
```json
{ "group_id": "grp_06MNO", "status": "declined" }
```

#### `GET /groups/{group_id}`
Get group details.

**Response `200`**
```json
{
  "id": "grp_06MNO",
  "status": "active",
  "members": [
    { "user_id": "usr_01HXZ9", "name": "Anjali D.", "role": "initiator" },
    { "user_id": "usr_04GHI",  "name": "Rahul M.",  "role": "member" }
  ],
  "pickup_time": "2024-06-10T08:30:00+05:30",
  "vehicle_type": "auto",
  "estimated_total_fare_inr": 130.0,
  "estimated_per_person_inr": 65.0
}
```

#### `GET /groups/{group_id}/members`
List group members.

#### `DELETE /groups/{group_id}/leave`
Leave a group (triggers re-matching if group still viable).

---

### Fare

#### `GET /fare/{group_id}/estimate`
Get fare estimate before the ride.

**Response `200`**
```json
{
  "group_id": "grp_06MNO",
  "distance_km": 11.2,
  "vehicle_type": "auto",
  "base_fare_inr": 130.0,
  "per_person_inr": 65.0,
  "breakdown": [
    { "user_id": "usr_01HXZ9", "name": "Anjali D.", "amount_inr": 65.0 },
    { "user_id": "usr_04GHI",  "name": "Rahul M.",  "amount_inr": 65.0 }
  ],
  "savings_vs_solo_inr": 65.0
}
```

#### `POST /fare/{group_id}/settle`
Record the actual fare after the ride.

**Request**
```json
{
  "actual_total_inr": 145.0,
  "paid_by_user_id": "usr_01HXZ9"
}
```

**Response `200`**
```json
{
  "settlement_id": "stl_07PQR",
  "per_person_inr": 72.5,
  "owes": [
    { "from_user_id": "usr_04GHI", "to_user_id": "usr_01HXZ9", "amount_inr": 72.5 }
  ]
}
```

#### `GET /fare/{group_id}/breakdown`
Get detailed fare breakdown for a completed ride.

---

### Chat

#### `GET /chat/{group_id}/messages`
Fetch message history. Query params: `limit` (default 50), `before_id` (for pagination).

**Response `200`**
```json
{
  "group_id": "grp_06MNO",
  "messages": [
    {
      "id": "msg_08STU",
      "sender_id": "usr_01HXZ9",
      "sender_name": "Anjali D.",
      "text": "I'm near Gate 1, see you in 2 mins!",
      "sent_at": "2024-06-10T08:28:00Z"
    }
  ]
}
```

---

### Safety

#### `POST /safety/reports`
File a report against another user.

**Request**
```json
{
  "reported_user_id": "usr_04GHI",
  "group_id": "grp_06MNO",
  "category": "harassment",
  "description": "..."
}
```

**Response `201`**
```json
{ "report_id": "rpt_09VWX", "status": "submitted" }
```

#### `POST /safety/blocks/{user_id}`
Block a user (they won't appear in future matches).

**Response `200`**
```json
{ "blocked_user_id": "usr_04GHI", "blocked": true }
```

#### `DELETE /safety/blocks/{user_id}`
Unblock a user.

**Response `200`**
```json
{ "blocked_user_id": "usr_04GHI", "blocked": false }
```

#### `POST /safety/ratings`
Rate a co-rider after a completed ride.

**Request**
```json
{
  "rated_user_id": "usr_04GHI",
  "group_id": "grp_06MNO",
  "score": 5,
  "comment": "Very punctual and friendly!"
}
```

**Response `201`**
```json
{ "rating_id": "rat_10YZA", "new_average": 4.8 }
```

#### `POST /safety/sos`
Trigger an SOS alert (notifies trusted contacts + sends push to all group members).

**Request**
```json
{
  "group_id": "grp_06MNO",
  "lat": 18.5500,
  "lng": 73.8000,
  "message": "Feeling unsafe"
}
```

**Response `200`**
```json
{ "sos_id": "sos_11BCD", "notified_contacts": 2, "notified_group_members": 1 }
```

---

### Savings

#### `GET /savings/summary`
Lifetime savings summary for the authenticated user.

**Response `200`**
```json
{
  "total_rides": 42,
  "total_distance_km": 468.0,
  "total_saved_inr": 3150.0,
  "avg_saved_per_ride_inr": 75.0,
  "co2_saved_kg": 42.1
}
```

#### `GET /savings/history`
Paginated list of past rides with individual savings.

---

## WebSocket Events

Connect to: `ws://localhost/ws/group/{group_id}?token=<firebase_id_token>`

All frames are JSON objects with a `type` field.

### Client → Server

| `type` | Payload | Description |
|--------|---------|-------------|
| `chat_message` | `{ "text": "..." }` | Send a chat message to the group |
| `location_update` | `{ "lat": 18.59, "lng": 73.74 }` | Broadcast current location |
| `typing` | `{ "is_typing": true }` | Typing indicator |
| `ping` | — | Keepalive ping |

### Server → Client

| `type` | Payload | Description |
|--------|---------|-------------|
| `chat_message` | `{ "id", "sender_id", "sender_name", "text", "sent_at" }` | New message in group |
| `location_update` | `{ "user_id", "name", "lat", "lng", "updated_at" }` | Member location update |
| `member_joined` | `{ "user_id", "name" }` | A user joined the group |
| `member_left` | `{ "user_id", "name" }` | A user left the group |
| `typing` | `{ "user_id", "name", "is_typing" }` | Typing indicator |
| `group_status` | `{ "status": "active"/"completed"/"dissolved" }` | Group lifecycle change |
| `fare_updated` | `{ "per_person_inr", "total_inr" }` | Fare recalculated |
| `sos_alert` | `{ "user_id", "name", "lat", "lng", "message" }` | SOS alert from a member |
| `pong` | — | Keepalive response |

---

## Error Codes

| HTTP Status | Code | Meaning |
|-------------|------|---------|
| 400 | `VALIDATION_ERROR` | Request body failed validation |
| 401 | `UNAUTHORIZED` | Missing or invalid Firebase token |
| 403 | `FORBIDDEN` | Authenticated but not permitted |
| 404 | `NOT_FOUND` | Resource does not exist |
| 409 | `CONFLICT` | Duplicate resource or state conflict |
| 422 | `UNPROCESSABLE_ENTITY` | Semantic validation failure |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |
| 503 | `SERVICE_UNAVAILABLE` | Downstream service (DB / Redis) unavailable |

Error response body:
```json
{
  "detail": "Human-readable error message",
  "code": "NOT_FOUND",
  "field": "journey_id"   // optional, for validation errors
}
```
