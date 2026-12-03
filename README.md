# MARIO network rendering POC

Requires Node.js 20+ and npm. Frontend-only: `npm install && npm run dev`, open http://localhost:5173. Map tiles require internet; network overlay and graph are synthetic and local. Select a province, switch Map/Graph/Split, choose endpoints and calculate. Without API the frontend uses local Dijkstra.

Full routing: `docker compose up -d db` (image tag must be verified against registry), then in another terminal `cd api && npm install && npm start`. Start frontend as above. API uses pgRouting and PostGIS seed data. Frontend currently uses matching hardcoded synthetic topology, not API network ingestion. Province filtering is by label, not polygon. Route costs are arbitrary units. No authentication, production tile service, or concurrency control.

Benchmark next: generate 1k/10k/100k edges, compare GeoJSON and vector tiles, measure initial render, interaction FPS, API p50/p95 and route query latency. No benchmark results claimed. Dependencies and Docker execution not verified in this environment.
