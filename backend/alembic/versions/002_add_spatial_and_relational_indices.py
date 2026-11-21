"""Add spatial GiST indexes and relational foreign key indexes.

Revision ID: 002_add_spatial_and_relational_indices
Revises: 001_initial_schema
Create Date: 2026-11-21
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "002_add_spatial_and_relational_indices"
down_revision: Union[str, None] = "001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. PostGIS GiST Spatial Indexes for sub-millisecond proximity queries
    op.create_index(
        "idx_journeys_pickup_point_gist",
        "journeys",
        ["pickup_point"],
        postgresql_using="gist",
    )
    op.create_index(
        "idx_journeys_destination_point_gist",
        "journeys",
        ["destination_point"],
        postgresql_using="gist",
    )
    op.create_index(
        "idx_journeys_route_geom_gist",
        "journeys",
        ["route_geometry"],
        postgresql_using="gist",
    )

    # 2. Bounding box composite indexes on lat/lng
    op.create_index(
        "idx_journeys_pickup_lat_lng",
        "journeys",
        ["pickup_lat", "pickup_lng"],
    )

    # 3. Relational performance indexes
    op.create_index(
        "idx_ride_members_group_user",
        "ride_members",
        ["group_id", "user_id"],
    )
    op.create_index(
        "idx_ride_matches_pair",
        "ride_matches",
        ["journey_a_id", "journey_b_id"],
    )
    op.create_index(
        "idx_blocks_pair",
        "blocks",
        ["blocker_id", "blocked_id"],
    )


def downgrade() -> None:
    op.drop_index("idx_blocks_pair", "blocks")
    op.drop_index("idx_ride_matches_pair", "ride_matches")
    op.drop_index("idx_ride_members_group_user", "ride_members")
    op.drop_index("idx_journeys_pickup_lat_lng", "journeys")
    op.drop_index("idx_journeys_route_geom_gist", "journeys")
    op.drop_index("idx_journeys_destination_point_gist", "journeys")
    op.drop_index("idx_journeys_pickup_point_gist", "journeys")
