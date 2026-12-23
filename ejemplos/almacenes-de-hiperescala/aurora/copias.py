"""Qué se puede hacer cuando se caen algunas copias."""

from itertools import combinations

TRES = ("A", "B", "C"), 2, 2
SEIS = ("A", "A", "B", "B", "C", "C"), 4, 3


# region: peor
def peor(reparto, sin_zona, sueltas):
    """Lo que se puede hacer siempre, caigan las copias que caigan."""
    zonas, para_escribir, para_leer = reparto
    escribe = lee = True
    for zona in sorted(set(zonas)) if sin_zona else [None]:
        fuera = [n for n, suya in enumerate(zonas) if suya == zona]
        otras = [n for n in range(len(zonas)) if n not in fuera]
        for mas in combinations(otras, sueltas):
            quedan = len(zonas) - len(fuera) - len(mas)
            escribe = escribe and quedan >= para_escribir
            lee = lee and quedan >= para_leer
    return "lee y escribe" if escribe else "solo lee" if lee else "nada"
# endregion


print(f"{'se caen':26}{'3 copias, 2 y 2':>17}{'6 copias, 4 y 3':>17}")
for nombre, sin_zona, sueltas in (
        ("una copia", False, 1), ("dos copias", False, 2),
        ("una zona", True, 0), ("una zona y otra copia", True, 1),
        ("una zona y otras dos", True, 2)):
    print(f"{nombre:26}"
          + "".join(f"{peor(reparto, sin_zona, sueltas):>17}"
                    for reparto in (TRES, SEIS)))
