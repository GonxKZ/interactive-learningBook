CREATE TABLE particula (id INTEGER PRIMARY KEY, v INTEGER);
INSERT INTO particula (v) VALUES (3), (-1), (4), (-1), (5), (-9), (2), (-6);

-- region: consulta
SELECT sum(v * v) FROM particula WHERE v > 0;
-- endregion
