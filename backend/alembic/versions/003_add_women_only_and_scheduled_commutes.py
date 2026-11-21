"""Add is_women_only to journeys and create scheduled_commutes table.

Revision ID: 003_add_women_only_and_scheduled_commutes
Revises: 002_add_spatial_and_relational_indices
Create Date: 2026-11-22
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "003_add_women_only_and_scheduled_commutes"
down_revision: Union[str, None] = "002_add_spatial_and_relational_indices"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add is_women_only to journeys
    op.add_column(
        "journeys",
        sa.Column("is_women_only", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )
    op.create_index("idx_journeys_is_women_only", "journeys", ["is_women_only"])

    # 2. Create scheduled_commutes table
    op.create_table(
        "scheduled_commutes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("pickup_lat", sa.Float(), nullable=False),
        sa.Column("pickup_lng", sa.Float(), nullable=False),
        sa.Column("pickup_address", sa.Text(), nullable=True),
        sa.Column("destination_lat", sa.Float(), nullable=False),
        sa.Column("destination_lng", sa.Float(), nullable=False),
        sa.Column("destination_address", sa.Text(), nullable=True),
        sa.Column("vehicle_category", sa.String(20), nullable=False),
        sa.Column("departure_time", sa.String(5), nullable=False),
        sa.Column("days_of_week", sa.String(100), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("idx_scheduled_commutes_user_id", "scheduled_commutes", ["user_id"])
    op.create_index("idx_scheduled_commutes_is_active", "scheduled_commutes", ["is_active"])


def downgrade() -> None:
    op.drop_index("idx_scheduled_commutes_is_active", table_name="scheduled_commutes")
    op.drop_index("idx_scheduled_commutes_user_id", table_name="scheduled_commutes")
    op.drop_table("scheduled_commutes")

    op.drop_index("idx_journeys_is_women_only", table_name="journeys")
    op.drop_column("journeys", "is_women_only")
