"""Las mismas claves, en orden y revueltas."""

import random

from arbol import CABEN, Arbol

CUANTAS = 300_000
en_orden = list(range(CUANTAS))
revueltas = random.Random(5).sample(en_orden, CUANTAS)

print(f"{CUANTAS} claves            niveles   hojas   ocupadas al")
for titulo, claves, borde in (
        ("revueltas", revueltas, False),
        ("en orden", en_orden, False),
        ("en orden, con el truco", en_orden, True),
        ("revueltas, con el truco", revueltas, True)):
    arbol = Arbol(borde)
    for clave in claves:
        arbol.mete(clave)
    niveles, hojas = arbol.hojas()
    assert [c for hoja in hojas for c in hoja.claves] == en_orden
    print(f"{titulo:28}{niveles:4}{len(hojas):8}"
          f"{CUANTAS / len(hojas) / CABEN:12.0%}")
