"""Package init — imports all models so Alembic can discover them."""

from app.models.user import User, Verification, TrustedContact, ScheduledCommute  # noqa: F401
from app.models.journey import Journey  # noqa: F401
from app.models.match import RideMatch  # noqa: F401
from app.models.group import RideGroup, RideMember  # noqa: F401
from app.models.fare import FareEstimate, FareSettlement  # noqa: F401
from app.models.communication import Message, Notification  # noqa: F401
from app.models.safety import Rating, Report, Block  # noqa: F401
from app.models.community import Community, CommunityMember  # noqa: F401
from app.models.location import LocationUpdate  # noqa: F401
