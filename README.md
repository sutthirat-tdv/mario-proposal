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


## Access management (v0.6 — simulated RBAC)

Use Preview as demo user and Access management as the demo administrator. Create, rename and delete unassigned roles, edit the permission matrix, and assign multiple roles to synthetic users. Protected administrator and access-management permission cannot be reassigned. Unknown identities/permissions and empty role sets deny access. Navigation and action handlers reflect grants. Changes reset on refresh.

This is NOT real authentication or authorization: browser state, hardcoded data and the existing NestJS API are not a security boundary. No NT IAM, Redis sessions, backend guards, data scopes, durable role changes or real audit events are implemented. Do not use real data.

Production proposal: NT IAM owns authentication/MFA/password policy. Use direct OIDC Authorization Code + PKCE with NestJS BFF if supported, SAML as fallback. ISOP owns application RBAC in PostgreSQL using immutable issuer/subject identities. Permission catalog is deployment-controlled; authorized administrators manage grants. Backend guards must enforce every protected API and resource scope separately; audit grant changes transactionally and invalidate cached permissions on revocation. Never trust frontend user identity or role. Confirm NT logout and failed-login audit integration separately.

Proposed schema (not wired to app): db/rbac.sql. Apply separately with docker compose exec -T db psql -U mario -d mario < db/rbac.sql. No production administrator is seeded; bootstrap through verified IAM identity and approved provisioning.

Run node --test src/*.test.mjs. Browser build, database migration and real IAM integration require validation.


## Geographic access (v0.7 — RBAC + ABAC simulation)

Access management now includes a Data scope / ABAC table. The protected demo administrator has explicit global scope; planner starts with Bangkok and Chiang Mai, operator Bangkok, viewer Phuket. Edit each non-admin user's assigned provinces independently of roles. Empty scope means no network data. Switch demo users to inspect map/graph, inventory, route calculation and allocations. The planner's All authorized provinces filter never expands the user's scope.

Policy: RBAC permits the action AND ABAC permits all resource endpoint provinces. A cross-province duct needs both endpoint provinces; a path/allocation needs every duct in scope. Unknown/missing resources deny access. The map and graph use the scoped subgraph; inventory and allocation lists are scoped; edits, reserve/rent, convert/cancel/release check the entire target. Capacity aggregates include hidden allocation holds on visible ducts so availability remains accurate. The global reset and default capacity update require explicit global scope plus settings:write. Scope assignment is independent of role; no arbitrary policy language or IAM integration is implemented.

Proposed PostgreSQL migration: apply db/rbac.sql then db/abac.sql. Production needs trusted IAM identity, server-side policy enforcement before returning GeoJSON/vector tiles or routing, authorization over all actual provinces traversed by geometry, and transactional revalidation before allocation. Endpoint-only labels are a synthetic POC simplification. No real security boundary: the entire synthetic topology is bundled into the browser; existing NestJS endpoints are unchanged and unauthenticated. All scope edits reset on refresh. No production data or actual audit events.

Run node --test src/*.test.mjs. No benchmark or browser validation claimed.
