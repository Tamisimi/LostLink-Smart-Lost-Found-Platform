# Custom PostgreSQL 16 image with BOTH pgvector and PostGIS pre-installed.
# Fixes the compatibility gap noted in TDD Section 3.
FROM pgvector/pgvector:pg16

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       postgresql-16-postgis-3 \
       postgresql-16-postgis-3-scripts \
    && rm -rf /var/lib/apt/lists/*

COPY init-extensions.sql /docker-entrypoint-initdb.d/01-init-extensions.sql
