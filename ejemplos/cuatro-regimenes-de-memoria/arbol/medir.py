"""Ejecuta varios programas por turnos y se queda con la vez que menos procesador ha gastado cada uno."""

import shlex
import subprocess
import sys
from pathlib import Path


# region: mide
def mide(orden):
    apunta = ["/usr/bin/time", "-o", "cuenta", "-f", "%U %S %M %R"]
    subprocess.run([*apunta, *orden], stdout=subprocess.DEVNULL, check=True)
    programa, nucleo, kib, fallos = Path("cuenta").read_text().split()
    return float(programa), float(nucleo), int(kib) // 1024, int(fallos)


def por_turnos(ordenes, vueltas):
    veces = [[mide(orden) for orden in ordenes] for _ in range(vueltas)]
    return [min(suyas, key=lambda una: una[0] + una[1]) for suyas in zip(*veces)]
# endregion


nombres, ordenes = zip(*(linea.strip().split(": ") for linea in sys.stdin))
print(f"{'':26}{'programa':>10}{'núcleo':>9}{'memoria':>12}{'fallos de página':>19}")
for nombre, medida in zip(nombres, por_turnos([shlex.split(una) for una in ordenes], int(sys.argv[1]))):
    programa, nucleo, mib, fallos = medida
    print(f"{nombre:26}{programa:8.2f} s{nucleo:7.2f} s{mib:8} MiB{fallos:19}")
