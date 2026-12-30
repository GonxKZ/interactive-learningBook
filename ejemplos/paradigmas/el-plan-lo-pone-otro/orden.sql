CREATE TABLE particula (id INTEGER PRIMARY KEY, v INTEGER);

.print sin índice
EXPLAIN QUERY PLAN SELECT v FROM particula ORDER BY v;

CREATE INDEX por_v ON particula (v);
.print con índice
EXPLAIN QUERY PLAN SELECT v FROM particula ORDER BY v;
