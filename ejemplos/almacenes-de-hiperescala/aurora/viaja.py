"""Lo que sale por la red al cambiar unas filas."""

import random

PAGINA = 16 * 1024
FILAS_POR_PAGINA = 100
PAGINAS = 100_000
CAMBIOS = 10_000             # filas cambiadas entre dos volcados
APUNTE = 150                 # bytes de un registro de rehacer


# region: viaja
def clasica(cambios):
    """Los dos diarios, y cada página dos veces, por si se va la luz a
    media página. Todo a cuatro discos."""
    tocadas = {fila // FILAS_POR_PAGINA for fila in cambios}
    diarios = 2 * APUNTE * len(cambios)
    return 4 * (diarios + 2 * PAGINA * len(tocadas))


def solo_el_diario(cambios):
    """El diario, a seis copias."""
    return 6 * APUNTE * len(cambios)
# endregion


azar = random.Random(2017)
filas = PAGINAS * FILAS_POR_PAGINA
sueltas = [azar.randrange(filas) for _ in range(CAMBIOS)]
seguidas = list(range(CAMBIOS))

print(f"{'MB por la red':26}{'cuatro discos':>14}{'seis copias':>13}")
for nombre, cambios in (("filas sueltas", sueltas),
                        ("filas seguidas", seguidas)):
    print(f"{nombre:26}{clasica(cambios) / 1e6:14.1f}"
          f"{solo_el_diario(cambios) / 1e6:13.1f}")
