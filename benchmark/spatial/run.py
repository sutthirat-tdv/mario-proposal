import argparse, csv, json, math, platform, random, statistics, time
from pathlib import Path
import psycopg
import pyodbc

P = argparse.ArgumentParser()
P.add_argument("--points", type=int, default=100000)
P.add_argument("--iterations", type=int, default=100)
P.add_argument("--rounds", type=int, default=3)
P.add_argument("--seed", type=int, default=42)
P.add_argument("--out", default="results")
P.add_argument("--setup", action="store_true", help="Recreate benchmark tables only")
P.add_argument("--allow-emulation", action="store_true")
a = P.parse_args()
if min(a.points, a.iterations, a.rounds) < 1:
    P.error("counts must be positive")
if platform.machine().lower() in ("arm64", "aarch64") and not a.allow_emulation:
    P.error("SQL Server requires amd64; use native x86 host or explicitly allow emulation")
out = Path(a.out)
out.mkdir(parents=True, exist_ok=True)
pg = psycopg.connect("host=localhost port=55432 dbname=spatial user=postgres password=benchmark_local", autocommit=True)
ms = pyodbc.connect("DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost,51433;DATABASE=master;UID=sa;PWD=Benchmark_Local123!;Encrypt=yes;TrustServerCertificate=yes", autocommit=True)
rng = random.Random(a.seed)
# Synthetic clustered points in planar longitude/latitude coordinates.
# Not actual NT data; distance is in coordinate degrees, not meters.
rows = []
for i in range(a.points):
    cx, cy = [(100.5,13.75),(98.98,18.79),(102.83,16.44),(100.47,7.0)][i % 4]
    x, y = cx+rng.uniform(-.5,.5), cy+rng.uniform(-.5,.5)
    rows.append((i+1, i%4, "POINT(%.8f %.8f)" % (x,y)))
if a.setup:
    with pg.cursor() as c:
        c.execute("CREATE EXTENSION IF NOT EXISTS postgis")
        c.execute("DROP TABLE IF EXISTS bench_spatial_points")
        c.execute("CREATE TABLE bench_spatial_points(id int PRIMARY KEY, org int NOT NULL, geom geometry(Point,4326) NOT NULL)")
        c.executemany("INSERT INTO bench_spatial_points VALUES (%s,%s,ST_GeomFromText(%s,4326))", rows)
        c.execute("CREATE INDEX bench_geom ON bench_spatial_points USING gist(geom)")
        c.execute("CREATE INDEX bench_org ON bench_spatial_points(org)")
        c.execute("ANALYZE bench_spatial_points")
    c = ms.cursor()
    c.execute("DROP TABLE IF EXISTS dbo.bench_spatial_points")
    c.execute("CREATE TABLE dbo.bench_spatial_points(id int PRIMARY KEY, org int NOT NULL, geom geometry NOT NULL)")
    c.fast_executemany = True
    for start in range(0,len(rows),5000):
        c.executemany("INSERT INTO dbo.bench_spatial_points VALUES (?,?,geometry::STGeomFromText(?,4326))",rows[start:start+5000])
    c.execute("CREATE SPATIAL INDEX bench_geom ON dbo.bench_spatial_points(geom) USING GEOMETRY_AUTO_GRID WITH (BOUNDING_BOX=(95,5,106,21))")
    c.execute("CREATE INDEX bench_org ON dbo.bench_spatial_points(org)")
    c.execute("UPDATE STATISTICS dbo.bench_spatial_points")
    c.close()
def query(engine, scenario, wkt):
    if engine == "postgis":
        if scenario == "nearest":
            return "SELECT id FROM bench_spatial_points ORDER BY geom <-> ST_GeomFromText(%s,4326), id LIMIT 10", (wkt,)
        scope = " AND org=0" if scenario=="scoped_viewport" else ""
        return "SELECT id FROM bench_spatial_points WHERE ST_Intersects(geom,ST_GeomFromText(%s,4326))"+scope+" ORDER BY id",(wkt,)
    if scenario == "nearest":
        return "SELECT TOP (10) id FROM dbo.bench_spatial_points WHERE geom.STDistance(geometry::STGeomFromText(?,4326)) IS NOT NULL ORDER BY geom.STDistance(geometry::STGeomFromText(?,4326)), id",(wkt,wkt)
    scope = " AND org=0" if scenario=="scoped_viewport" else ""
    return "SELECT id FROM dbo.bench_spatial_points WHERE geom.STIntersects(geometry::STGeomFromText(?,4326))=1"+scope+" ORDER BY id",(wkt,)
def run(engine, scenario, wkt):
    conn = pg if engine=="postgis" else ms
    sql, params = query(engine,scenario,wkt)
    c=conn.cursor()
    start=time.perf_counter_ns()
    c.execute(sql,params)
    ids=[r[0] for r in c.fetchall()]
    elapsed=(time.perf_counter_ns()-start)/1e6
    c.close()
    return elapsed, ids
# Validate dataset identity, not merely row count.
for engine,conn,sql in [
    ("postgis",pg,"SELECT id,org,ST_X(geom),ST_Y(geom) FROM bench_spatial_points ORDER BY id"),
    ("sqlserver",ms,"SELECT id,org,geom.STX,geom.STY FROM dbo.bench_spatial_points ORDER BY id")]:
    c=conn.cursor(); c.execute(sql); actual=c.fetchall(); c.close()
    expected=[(i,o,*map(float,w[6:-1].split())) for i,o,w in rows]
    if len(actual)!=len(expected) or any(tuple(x[:2])!=y[:2] or any(abs(float(u)-v)>1e-9 for u,v in zip(x[2:],y[2:])) for x,y in zip(actual,expected)):
        raise RuntimeError(engine+" dataset mismatch; run --setup")
def rectangle(x,y,d):
    return f"POLYGON(({x-d} {y-d},{x+d} {y-d},{x+d} {y+d},{x-d} {y+d},{x-d} {y-d}))"
scenarios={
    "viewport":rectangle(100.5,13.75,.1),
    "scoped_viewport":rectangle(100.5,13.75,.1),
    "area": "POLYGON((100 13.3,101 13.4,100.8 14.2,100.1 14.1,100 13.3))",
    "intersection": "LINESTRING(100 13.3,101 14.2)",
    "nearest":"POINT(100.51 13.76)"
}
# Point/line exact intersection is usually empty: use a narrow polygon corridor instead.
scenarios["intersection"]="POLYGON((100 13.3,101 14.2,101 14.22,100 13.32,100 13.3))"
records=[]
engines=["postgis","sqlserver"]
for scenario,wkt in scenarios.items():
    expected=run("postgis",scenario,wkt)[1]
    if expected != run("sqlserver",scenario,wkt)[1] or not expected:
        raise RuntimeError("Incorrect or empty result: "+scenario)
    for round_id in range(a.rounds):
        for engine in engines[::1 if round_id%2==0 else -1]:
            for _ in range(10): run(engine,scenario,wkt)
            for i in range(a.iterations):
                ms_elapsed,ids=run(engine,scenario,wkt)
                if ids!=expected: raise RuntimeError("Result mismatch")
                records.append(dict(engine=engine,scenario=scenario,round=round_id+1,iteration=i+1,latency_ms=ms_elapsed,rows=len(ids)))
        print(scenario,round_id+1,"complete",flush=True)
with (out/"raw.csv").open("w",newline="") as f:
    writer=csv.DictWriter(f,fieldnames=list(records[0])); writer.writeheader(); writer.writerows(records)
def percentile(v,p):
    return sorted(v)[max(0,math.ceil(len(v)*p)-1)]
summary=[]
for scenario in scenarios:
    for engine in engines:
        v=[r["latency_ms"] for r in records if r["engine"]==engine and r["scenario"]==scenario]
        summary.append(dict(engine=engine,scenario=scenario,samples=len(v),p50_ms=percentile(v,.5),p95_ms=percentile(v,.95),p99_ms=percentile(v,.99),mean_ms=statistics.mean(v),correctness="matched"))
with (out/"summary.csv").open("w",newline="") as f:
    writer=csv.DictWriter(f,fieldnames=list(summary[0])); writer.writeheader(); writer.writerows(summary)
with pg.cursor() as c:
    c.execute("SELECT version(),postgis_full_version()"); pg_version=c.fetchone()
c=ms.cursor(); c.execute("SELECT @@VERSION"); ms_version=c.fetchone()[0]; c.close()
(out/"environment.json").write_text(json.dumps(dict(host=platform.platform(),machine=platform.machine(),python=platform.python_version(),seed=a.seed,points=a.points,iterations=a.iterations,rounds=a.rounds,emulation_allowed=a.allow_emulation,postgres=pg_version,sqlserver=ms_version,measurement="client execute + fetch all IDs; warm single connection",scenarios=scenarios),indent=2))
print("Results:",out.resolve())
pg.close(); ms.close()
