"""Ejecuta cada programa varias veces y se queda con la vez que menos procesador ha gastado."""

import os
import shlex
import sys


# region: mide
def mide(orden):
    pid = os.posix_spawnp(orden[0], orden, os.environ, file_actions=SIN_SALIDA)
    _, estado, uso = os.wait4(pid, 0)
    if estado != 0:
        sys.exit(f"ha fallado: {orden}")
    return uso.ru_utime + uso.ru_stime, uso.ru_maxrss // 1024, uso.ru_minflt
# endregion


SIN_SALIDA = [(os.POSIX_SPAWN_OPEN, 1, os.devnull, os.O_WRONLY, 0)]
VECES = int(sys.argv[1])

print(f"{'':26}{'CPU':>9}{'memoria':>12}{'fallos de página':>20}")
for linea in sys.stdin:
    nombre, orden = linea.strip().split(": ")
    segundos, mib, fallos = min(mide(shlex.split(orden)) for _ in range(VECES))
    print(f"{nombre:26}{segundos:7.2f} s{mib:8} MiB{fallos:20}")
