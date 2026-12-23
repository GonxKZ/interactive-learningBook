"""Guardar una de cada dieciséis trazas, decidiéndolo de dos maneras."""

import hashlib
import random

azar = random.Random(16)
TRAMOS = 20
CADA = 16


# region: decide
def por_su_cuenta(traza):
    return azar.randrange(CADA) == 0


def por_el_numero(traza):
    """Todas las máquinas llegan a lo mismo sin hablarse."""
    resumen = hashlib.sha256(traza.to_bytes(8)).digest()
    return int.from_bytes(resumen[:8]) < 2**64 // CADA
# endregion


print(f"100 000 trazas de {TRAMOS} tramos, cada uno en una máquina")
print(f"{'':16}{'guardado':>9}{'con algo':>10}{'enteras':>9}")
for nombre, decide in (("cada uno decide", por_su_cuenta),
                       ("por el número", por_el_numero)):
    guardados = algo = enteras = 0
    for _ in range(100_000):
        traza = azar.getrandbits(64)
        suyos = sum(decide(traza) for _ in range(TRAMOS))
        guardados += suyos
        algo += suyos > 0
        enteras += suyos == TRAMOS
    print(f"{nombre:16}"
          f"{guardados / 1000 / TRAMOS:7.1f} %{algo:10}{enteras:9}")
