# Benchmark 01 — Spatial Database

Compare PostgreSQL/PostGIS and SQL Server Spatial using the same deterministic synthetic point dataset, indexed queries, and client-side elapsed time. Independent of the map prototype. No measured results are included.

## Run locally

Prerequisites: native x86-64 Docker host recommended, Docker Compose, Python 3.10+, Microsoft ODBC Driver 18 and unixODBC (install using Microsoft instructions for your OS). Allocate at least 8 GB Docker memory plus host overhead. Image availability must be checked with compose pull. SQL Server Developer is for non-production testing only; local passwords are disposable and ports bind to loopback.

```sh
cd benchmark/spatial
docker compose pull
docker compose up -d
docker compose logs --tail=30
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python run.py --setup --points 100000
python run.py --points 100000 --out results/repeat
docker compose down
```

Wait until both databases accept connections before running. On ARM, SQL Server runs under emulation if supported; pass --allow-emulation only for exploratory results, not a fair native performance comparison. PostGIS image architecture may also vary. Record actual image digests, Docker allocation, CPU model, host RAM and emulation status separately. Do not expose these services publicly.

--setup drops and recreates only the dedicated benchmark tables. Use --points 200000 --setup for a separate scale-up run and distinct --out. Defaults: seed 42, 3 rounds, 100 measured iterations per scenario/engine/round, 10 warmups per block, alternating engine order. Run on an idle host.

## Scenarios

- Viewport rectangle and organization-scoped viewport.
- Irregular area polygon.
- Narrow polygon corridor intersection with points.
- Nearest ten points (planar coordinate distance, not geodesic meters).

All queries return ordered IDs and verify identical nonempty results. The dataset is clustered synthetic points, not real NT assets or a complete 8,000 km route network. Scope is a synthetic org attribute, not full authorization. Nearest-neighbor implementations may use different plans; inspect plans before drawing conclusions.

## Evidence

results/raw.csv, summary.csv, environment.json. P50/P95/P99 use nearest-rank percentiles. Latency includes driver roundtrip and fetching IDs; excludes browser rendering, setup and graph routing. This is a warm single-client component benchmark, not BNFR-001 acceptance or a 100-user load test. Capture CPU/memory separately with docker stats, query plans with EXPLAIN (ANALYZE, BUFFERS) and SQL Server actual execution plans. Do not compare timings from emulated and native engines as equivalent. Record index sizes, image digests, resource limits and any errors in the ARB report. Repeat with representative query locations and line geometries before production decisions.

References: https://postgis.net/docs/ST_Intersects.html ; https://learn.microsoft.com/en-us/sql/relational-databases/spatial/spatial-indexes-overview ; https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server
