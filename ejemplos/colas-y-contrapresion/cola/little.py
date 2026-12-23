"""Tres colas que no se parecen. De la última se calla un número."""

import sys
from collections import deque

from cola import medias, simula

# region: colas
COLAS = {
    "una mano, por orden": dict(por_segundo=800, tarda=0.001),
    "cuatro manos lentas": dict(por_segundo=500, tarda=0.007, manos=4),
    "una mano, primero el último": dict(por_segundo=980, tarda=0.001, turno=deque.pop),
}
# endregion

print("                              llegan por segundo   hay dentro   tarda cada uno")
for nombre, cola in COLAS.items():
    llegan, dentro, tarda = medias(*simula(cuantos=200_000, **cola))
    callado = "callar" in sys.argv and nombre.endswith("último")
    dice = "?" if callado else f"{1000 * tarda:.1f} ms"
    print(f"{nombre:<28} {llegan:>19.0f} {dentro:>12.1f} {dice:>16}")
