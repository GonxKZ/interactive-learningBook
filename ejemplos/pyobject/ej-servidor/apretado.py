import os
from array import array

def propia():
    with open("/proc/self/smaps_rollup") as mapa:
        for linea in mapa:
            if linea.startswith("Private_Dirty:"):
                return int(linea.split()[1]) // 1024

# region: datos
sueltos = [float(i) for i in range(2_000_000)]
juntos = array("d", range(2_000_000))
# endregion

for nombre, datos in ("lista", sueltos), ("array", juntos):
    if os.fork() == 0:
        antes = propia()
        total = sum(datos)
        print(nombre, "->", propia() - antes, "MiB", flush=True)
        os._exit(0)
    os.wait()
