"""Las fotos de treinta mil personas en ocho máquinas, repartidas por dueño
o por foto."""

import hashlib
import random
from collections import Counter

MAQUINAS = 8
azar = random.Random(2004)


def cual(clave):
    return hashlib.sha256(clave.encode()).digest()[0] % MAQUINAS


# region: gente
def gente(cuantos=30_000):
    """Cada persona tiene unas fotos, y a unas pocas las mira medio
    mundo. La segunda de la lista tiene la mitad de visitas que la
    primera, la tercera un tercio, y así."""
    for puesto in range(1, cuantos + 1):
        fotos = 1 + int(azar.expovariate(1 / 20))
        yield f"persona {puesto}", fotos, 1_000_000 / puesto
# endregion


# region: reparte
def reparte(por_dueño):
    guarda, sirve, preguntas, visitas_en_total = Counter(), Counter(), 0, 0
    for persona, fotos, visitas in personas:
        donde = [cual(persona if por_dueño else f"{persona}/{foto}")
                 for foto in range(fotos)]
        for maquina in donde:
            guarda[maquina] += 1
            sirve[maquina] += visitas / fotos
        # Para enseñar su página hay que ir a todas las que tengan algo.
        preguntas += visitas * len(set(donde))
        visitas_en_total += visitas
    media = visitas_en_total / MAQUINAS
    return (max(guarda.values()) * MAQUINAS / sum(guarda.values()),
            max(sirve.values()) / media, preguntas / visitas_en_total)
# endregion


personas = list(gente())
print(f"{'':12}{'fotos que guarda':>18}{'visitas que atiende':>21}"
      f"{'máquinas por página':>21}")
print(f"{'':12}{'la que más':>18}{'la que más':>21}")
for nombre, por_dueño in ("por dueño", True), ("por foto", False):
    guarda, sirve, preguntas = reparte(por_dueño)
    print(f"{nombre:12}{guarda:16.2f} x{sirve:19.2f} x{preguntas:21.1f}")
