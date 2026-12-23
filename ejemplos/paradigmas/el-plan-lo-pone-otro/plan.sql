CREATE TABLE particula (id INTEGER PRIMARY KEY, v INTEGER);
INSERT INTO particula (v) SELECT value % 2000 - 999 FROM generate_series(0, 99999);

.stats vmstep
.eqp on
.print sin índice
SELECT sum(v * v) FROM particula WHERE v > 990;

.eqp off
.stats off
CREATE INDEX por_v ON particula (v);
.stats vmstep
.eqp on
.print con índice
SELECT sum(v * v) FROM particula WHERE v > 990;
