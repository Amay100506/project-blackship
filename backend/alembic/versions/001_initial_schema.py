"""Initial database schema with PostGIS support.

Revision ID: 001_initial_schema
Revises: None
Create Date: 2026-11-21
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
import geoalchemy2

revision: str = "001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Enable PostGIS Extension
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis;")
    op.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";')

    # 2. Users Table
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("firebase_uid", sa.String(128), unique=True, nullable=False),
        sa.Column("phone", sa.String(15), unique=True, nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(255), nullable=True),
        sa.Column("gender", sa.String(20), nullable=True),
        sa.Column("profile_photo_url", sa.String(500), nullable=True),
        sa.Column("home_address", sa.Text(), nullable=True),
        sa.Column("work_address", sa.Text(), nullable=True),
        sa.Column("preferred_vehicle", sa.String(20), nullable=True),
        sa.Column("avg_rating", sa.Float(), server_default="5.0", nullable=False),
        sa.Column("total_rides", sa.Integer(), server_default="0", nullable=False),
        sa.Column("total_savings_inr", sa.Float(), server_default="0.0", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("is_verified", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("fcm_token", sa.String(500), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("idx_users_phone", "users", ["phone"])
    op.create_index("idx_users_firebase_uid", "users", ["firebase_uid"])

    # 3. Journeys Table with PostGIS Geography
    op.create_table(
        "journeys",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("pickup_address", sa.Text(), nullable=True),
        sa.Column("pickup_lat", sa.Float(), nullable=False),
        sa.Column("pickup_lng", sa.Float(), nullable=False),
        sa.Column("pickup_point", geoalchemy2.Geography(geometry_type="POINT", srid=4326), nullable=False),
        sa.Column("destination_address", sa.Text(), nullable=True),
        sa.Column("destination_lat", sa.Float(), nullable=False),
        sa.Column("destination_lng", sa.Float(), nullable=False),
        sa.Column("destination_point", geoalchemy2.Geography(geometry_type="POINT", srid=4326), nullable=False),
        sa.Column("route_geometry", geoalchemy2.Geography(geometry_type="LINESTRING", srid=4326), nullable=True),
        sa.Column("route_distance_km", sa.Float(), nullable=True),
        sa.Column("route_duration_min", sa.Float(), nullable=True),
        sa.Column("vehicle_category", sa.String(20), nullable=False),
        sa.Column("seats_available", sa.Integer(), server_default="1", nullable=False),
        sa.Column("departure_time", sa.DateTime(timezone=True), nullable=False),
        sa.Column("flexible_minutes", sa.Integer(), server_default="10", nullable=False),
        sa.Column("status", sa.String(20), server_default="pending", nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("solo_fare_estimate_inr", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("idx_journeys_user_id", "journeys", ["user_id"])
    op.create_index("idx_journeys_departure_time", "journeys", ["departure_time"])
    op.create_index("idx_journeys_status", "journeys", ["status"])

    # 4. Ride Matches Table
    op.create_table(
        "ride_matches",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("journey_a_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("journeys.id", ondelete="CASCADE"), nullable=False),
        sa.Column("journey_b_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("journeys.id", ondelete="CASCADE"), nullable=False),
        sa.Column("score_pickup", sa.Float(), nullable=False),
        sa.Column("score_destination", sa.Float(), nullable=False),
        sa.Column("score_route", sa.Float(), nullable=False),
        sa.Column("score_time", sa.Float(), nullable=False),
        sa.Column("score_savings", sa.Float(), nullable=False),
        sa.Column("match_score", sa.Float(), nullable=False),
        sa.Column("pickup_distance_km", sa.Float(), nullable=False),
        sa.Column("destination_distance_km", sa.Float(), nullable=False),
        sa.Column("shared_distance_km", sa.Float(), nullable=True),
        sa.Column("time_gap_minutes", sa.Float(), nullable=False),
        sa.Column("estimated_detour_minutes", sa.Float(), nullable=True),
        sa.Column("shared_fare_per_person_inr", sa.Float(), nullable=True),
        sa.Column("status", sa.String(20), server_default="pending", nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("idx_matches_score", "ride_matches", ["match_score"])

    # 5. Ride Groups Table
    op.create_table(
        "ride_groups",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(100), nullable=True),
        sa.Column("match_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_matches.id", ondelete="SET NULL"), nullable=True),
        sa.Column("status", sa.String(20), server_default="forming", nullable=False),
        sa.Column("max_members", sa.Integer(), server_default="4", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 6. Ride Members Table
    op.create_table(
        "ride_members",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("journey_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("journeys.id", ondelete="SET NULL"), nullable=True),
        sa.Column("role", sa.String(20), server_default="member", nullable=False),
        sa.Column("status", sa.String(20), server_default="pending", nullable=False),
        sa.Column("joined_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 7. Fare Estimates Table
    op.create_table(
        "fare_estimates",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False),
        sa.Column("total_distance_km", sa.Float(), nullable=False),
        sa.Column("solo_fare_inr", sa.Float(), nullable=False),
        sa.Column("shared_fare_per_person_inr", sa.Float(), nullable=False),
        sa.Column("num_members", sa.Integer(), nullable=False),
        sa.Column("savings_per_person_inr", sa.Float(), nullable=False),
        sa.Column("savings_pct", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 8. Fare Settlements Table
    op.create_table(
        "fare_settlements",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("amount_inr", sa.Float(), nullable=False),
        sa.Column("actual_distance_km", sa.Float(), nullable=True),
        sa.Column("payment_method", sa.String(50), nullable=True),
        sa.Column("status", sa.String(20), server_default="pending", nullable=False),
        sa.Column("settled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 9. Messages Table
    op.create_table(
        "messages",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False),
        sa.Column("sender_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("message_type", sa.String(20), server_default="text", nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("media_url", sa.String(500), nullable=True),
        sa.Column("is_deleted", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("idx_messages_group_created", "messages", ["group_id", "created_at"])

    # 10. Safety Ratings Table
    op.create_table(
        "ratings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False),
        sa.Column("rater_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("ratee_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 11. Safety Reports Table
    op.create_table(
        "reports",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("reporter_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("reported_user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("group_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ride_groups.id", ondelete="SET NULL"), nullable=True),
        sa.Column("reason", sa.String(50), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_resolved", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # 12. Blocks Table
    op.create_table(
        "blocks",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("blocker_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("blocked_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("blocks")
    op.drop_table("reports")
    op.drop_table("ratings")
    op.drop_table("messages")
    op.drop_table("fare_settlements")
    op.drop_table("fare_estimates")
    op.drop_table("ride_members")
    op.drop_table("ride_groups")
    op.drop_table("ride_matches")
    op.drop_table("journeys")
    op.drop_table("users")
