"""Lee el registro de la JVM y cuenta las pausas y las veces que el programa ha esperado sitio."""

import re
import sys


def duraciones(lineas, que):
    return sorted(
        float(ms.replace(",", "."))
        for linea in lineas
        if que in linea
        for ms in re.findall(r"([0-9.,]+)ms$", linea.strip())
    )


registro = sys.stdin.readlines()
pausas = duraciones(registro, "Pause")
medio, mayor = pausas[len(pausas) // 2], pausas[-1]
print(f"{sys.argv[1]:10} {len(pausas):3} pausas, la de en medio {medio:.2f} ms y la mayor {mayor:.2f} ms")
if esperas := duraciones(registro, "Allocation Stall (main)"):
    print(f"           dentro, {len(esperas)} esperas por falta de sitio, y la mayor {esperas[-1]:.1f} ms")
