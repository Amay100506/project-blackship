"""Dialect-safe spatial types that use PostGIS Geography on PostgreSQL and Text on SQLite."""

from __future__ import annotations

from typing import Optional
from geoalchemy2 import Geography
from sqlalchemy.types import Text, TypeDecorator


class PointGeography(TypeDecorator):
    """PostGIS POINT geography on PostgreSQL, Text representation on SQLite."""

    impl = Text
    cache_ok = True

    def __init__(self, srid: int = 4326, **kwargs):
        super().__init__()
        self.srid = srid
        self.kwargs = kwargs

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(Geography(geometry_type="POINT", srid=self.srid, **self.kwargs))
        return dialect.type_descriptor(Text())


class LineStringGeography(TypeDecorator):
    """PostGIS LINESTRING geography on PostgreSQL, Text representation on SQLite."""

    impl = Text
    cache_ok = True

    def __init__(self, srid: int = 4326, **kwargs):
        super().__init__()
        self.srid = srid
        self.kwargs = kwargs

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(Geography(geometry_type="LINESTRING", srid=self.srid, **self.kwargs))
        return dialect.type_descriptor(Text())
