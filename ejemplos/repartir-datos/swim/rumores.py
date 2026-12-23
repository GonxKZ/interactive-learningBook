"""Una noticia que corre entre máquinas que se llaman al azar."""

from random import Random
from statistics import mean

azar = Random(2007)


# region: rondas
def rondas(miembros, tambien_preguntan):
    """Los segundos que tardan todas en saber lo que sabe la 0."""
    saben, pasados = {0}, 0
    while len(saben) < miembros:
        ahora = set(saben)
        for una in range(miembros):
            otra = (una + azar.randrange(1, miembros)) % miembros
            if una in saben:
                ahora.add(otra)         # se lo cuenta
            elif tambien_preguntan and otra in saben:
                ahora.add(una)          # llamaba sin saberlo, y se entera
        saben, pasados = ahora, pasados + 1
    return pasados
# endregion


print("miembros   solo lo cuentan   se cuentan las dos   la más larga")
for miembros, veces in (10, 1000), (100, 500), (1000, 100), (10_000, 10):
    solo, las_dos = (
        [rondas(miembros, tambien) for _ in range(veces)]
        for tambien in (False, True)
    )
    print(f"{miembros:8}{mean(solo):18.1f}{mean(las_dos):21.1f}"
          f"{max(las_dos):15}")
