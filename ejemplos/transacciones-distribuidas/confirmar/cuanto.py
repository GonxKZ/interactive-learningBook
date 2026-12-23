"""Cuándo sabe Madrid que se ha confirmado, con las copias en otro país."""
from red import DISCO, viaje


# region: cuanto
def consenso(lider, copias):
    """Quien manda escribe, y espera a la más cercana de las otras."""
    return min(2 * viaje(lider, c) for c in copias if c != lider) + DISCO


def ida_y_vuelta(a, b, alli):
    return viaje(a, b) + alli + viaje(b, a)


UNA = "Madrid", "Fráncfort", "Virginia"      # la primera es quien manda
OTRA = "Bogotá", "Virginia", "Madrid"
en_madrid = consenso(UNA[0], UNA)
en_bogota = ida_y_vuelta("Madrid", "Bogotá", consenso(OTRA[0], OTRA))

CASOS = [
    ("las dos en la misma sala, sin copias", 2 * 0.25 + 2 * DISCO),
    ("Madrid y Bogotá, sin copias",
     ida_y_vuelta("Madrid", "Bogotá", DISCO) + DISCO),
    ("las dos en el grupo de Madrid", en_madrid),
    ("dos grupos, con dos fases", en_bogota + en_madrid),
    ("dos grupos, en paralelo", max(en_bogota, en_madrid)),
]
# endregion

print("copias de una cuenta:   ", ", ".join(UNA))
print("copias de la otra:      ", ", ".join(OTRA))
print()
for nombre, tarda in CASOS:
    print(f"{nombre:38}{tarda:6.1f} ms")
