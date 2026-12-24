"""Qué posibilidades tiene un mensaje de llegar entero si nadie repite lo que se pierde."""

from math import ceil

POR_PAQUETE = 1150
for kilobytes in (1, 10, 40, 120):
    paquetes = ceil(kilobytes * 1024 / POR_PAQUETE)
    llegan = [f"{100 * (1 - perdida) ** paquetes:5.1f} %".replace(".", ",") for perdida in (0.001, 0.01, 0.02)]
    print(f"{kilobytes:4} KB  {paquetes:4} paquetes  {'  '.join(llegan)}")
