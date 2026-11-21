"""Async SQLAlchemy engine, session factory, declarative base, and get_db dependency."""

from __future__ import annotations

import logging
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings

logger = logging.getLogger(__name__)

settings = get_settings()

db_url = settings.DATABASE_URL
# Configure production connection pool settings for PostgreSQL
try:
    engine_kwargs = {
        "echo": settings.ENVIRONMENT == "development",
        "pool_pre_ping": True,
    }
    # Only PostgreSQL supports connection pool sizing arguments in SQLAlchemy
    if "postgresql" in db_url:
        engine_kwargs.update({
            "pool_size": settings.DB_POOL_SIZE,
            "max_overflow": settings.DB_MAX_OVERFLOW,
            "pool_timeout": settings.DB_POOL_TIMEOUT,
            "pool_recycle": settings.DB_POOL_RECYCLE,
        })
    engine = create_async_engine(db_url, **engine_kwargs)
except Exception as e:
    logger.warning("Could not create async engine for %s: %s; falling back to sqlite+aiosqlite", db_url, e)
    engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
    autocommit=False,
)


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""

    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields a database session and closes it afterwards."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
