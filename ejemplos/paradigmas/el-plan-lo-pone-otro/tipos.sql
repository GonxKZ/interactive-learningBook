CREATE TABLE particula (id INTEGER PRIMARY KEY, v INTEGER);
INSERT INTO particula (v) VALUES (3), ('rápida');
SELECT v, typeof(v) FROM particula;
SELECT sum(w) FROM particula;
