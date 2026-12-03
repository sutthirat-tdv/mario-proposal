CREATE EXTENSION IF NOT EXISTS postgis;

CREATE EXTENSION IF NOT EXISTS pgrouting;

CREATE TABLE nodes (
    id bigint PRIMARY KEY,
    province text,
    geom geometry (Point, 4326)
);

INSERT INTO nodes SELECT p*12+i+1,province,ST_SetSRID(ST_MakePoint(x+cos(i*2.4)*(.025+i*.004),y+sin(i*2.4)*(.025+i*.004)),4326) FROM (VALUES (0,'Bangkok',100.50,13.75),(1,'Chiang Mai',98.98,18.79),(2,'Khon Kaen',102.83,16.44),(3,'Phuket',98.34,7.88)) v(p,province,x,y) CROSS JOIN generate_series(0,11) i;

CREATE INDEX nodes_geom_idx ON nodes USING gist (geom);

CREATE TABLE edges (
    id bigint PRIMARY KEY,
    source bigint REFERENCES nodes (id),
    target bigint REFERENCES nodes (id),
    cost float8,
    geom geometry (LineString, 4326)
);

INSERT INTO
    edges (id, source, target, cost)
SELECT
    i * 3 + d,
    i + 1,
    i + 1 + d,
    CASE
        WHEN d = 1 THEN 2
        ELSE 5
    END
FROM generate_series (0, 47) i
    CROSS JOIN (
        VALUES (1), (3)
    ) t (d)
WHERE
    i % 12 + d < 12;

INSERT INTO
    edges (id, source, target, cost)
SELECT 200 + i, i * 12 + 1, (i + 1) * 12 + 1, 500
FROM generate_series (0, 2) i;

UPDATE edges e
SET
    geom = ST_MakeLine (a.geom, b.geom)
FROM nodes a, nodes b
WHERE
    a.id = e.source
    AND b.id = e.target;

CREATE INDEX edges_geom_idx ON edges USING gist (geom);