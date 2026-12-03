# MARIO network rendering POC

Requires Node.js 20+ and npm. Frontend-only: `npm install && npm run dev`, open http://localhost:5173. Map tiles require internet; network overlay and graph are synthetic and local. Select a province, switch Map/Graph/Split, choose endpoints and calculate. Without API the frontend uses local Dijkstra.

Full routing: `docker compose up -d db` (image tag must be verified against registry), then in another terminal `cd api && npm install && npm start`. Start frontend as above. API uses pgRouting and PostGIS seed data. Frontend currently uses matching hardcoded synthetic topology, not API network ingestion. Province filtering is by label, not polygon. Route costs are arbitrary units. No authentication, production tile service, or concurrency control.

Benchmark next: generate 1k/10k/100k edges, compare GeoJSON and vector tiles, measure initial render, interaction FPS, API p50/p95 and route query latency. No benchmark results claimed. Dependencies and Docker execution not verified in this environment.

## Capacity simulation (v0.2)

The frontend now always uses local capacity-aware routing for the simulator; the existing backend route API remains capacity-unaware. Every duct starts with 10 synthetic integer capacity units and zero occupied units. Select a duct from the dropdown or click a map link, edit total/occupied volume, choose positive integer demand, then Calculate primary + alternative. Red links lack capacity; orange is primary; blue dashed is alternative (shared links may appear orange). Province scope restricts routing to visible edges. The alternate is the least-cost distinct simple path, not necessarily edge-disjoint. Edits are session-local and reset on refresh. No real reservation or concurrent allocation occurs.

Run routing unit tests with `node --test src/routing.test.mjs`. These cover shortest and alternative paths, insufficient capacity rerouting, disconnected networks, exact capacity and reverse direction. Build/browser and database integration are not verified.

## Inventory and settings (v0.3)

Use Planner, Duct inventory, Reservations & rentals, and Settings in the navigation. Inventory supports search, province and availability filters, capacity edits, direct reservation and rental. Planner supports reserving the primary or alternative path and renting the primary path. All segments must have sufficient capacity; reservation holds immediately, conversion to rental does not double-count, cancellation/release frees capacity. Settings default capacity applies on confirmed full reset only. Inventory totals are duct-units, not route capacity. All data is session-local; refresh resets it. No expiry, real contracts, pricing, database transactions, authentication or cross-user concurrency. Run `node --test src/*.test.mjs` for unit tests; runtime/build not verified.

## Route comparison (v0.4)

Planner accepts 0–10 alternative paths (default 3), in addition to the primary. Yen's algorithm returns up to the requested number of distinct loopless capacity-feasible paths ranked by cost. Select any candidate to inspect ordered nodes and per-duct occupancy, reservations, rentals, free capacity, and projected free capacity after allocation. The primary remains orange; the selected alternative is blue dashed except shared primary edges. Alternatives need not be edge-disjoint. Reserve or rent the selected path. Changes to demand, capacity, endpoints, or allocations invalidate results; recalculate. Costs and volumes are synthetic; routing remains frontend-local. Run `node --test src/*.test.mjs`. Browser build and integration remain unverified.

## Route display controls (v0.5)

Every calculated route has its own visibility checkbox and color picker. Use Show all, Alternatives only, Show selected only, Hide all, or Reset colors in Route comparison. Both MapLibre and ECharts use the same display preferences. The selected visible route takes precedence on shared ducts; otherwise the lowest-ranked visible route supplies their color. Hiding a route removes its highlight, not the underlying duct network or allocation eligibility. New calculations show all routes; colors are retained by rank for the current session. No browser build or visual regression testing has been performed.

## KML import (v0.6)

Planner > Import new graph accepts .kml up to 5 MB. Download public/sample-network.kml to try. One LineString represents one bidirectional duct; matching endpoints rounded to six decimal places define nodes. Point placemarks optionally name nodes. Intermediate coordinates preserve shape but do not create junctions; crossing lines are not automatically connected. ExtendedData keys capacity (default settings), used (default 0), cost (default geodesic polyline length in meters). Explicit costs must be positive and consistent in units across a dataset. Import validates before confirmed replacement and clears allocations. Imported scope is labeled Imported KML, not spatially classified. Select desired endpoints after import. Restore demo network is available. Session-local only; no KMZ, polygons, database persistence or browser verification. Limits: 5000 ducts, 10000 nodes.
