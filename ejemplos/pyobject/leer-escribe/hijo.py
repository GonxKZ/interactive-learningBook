import os

def propia():
    """Los MiB que este proceso ya no comparte con nadie."""
    with open("/proc/self/smaps_rollup") as mapa:
        for linea in mapa:
            if linea.startswith("Private_Dirty:"):
                return int(linea.split()[1]) // 1024

def nada():
    pass

def leer_numeros():
    for x in numeros:
        pass

def leer_ceros():
    for x in ceros:
        pass

# region: listas
numeros = [float(i) for i in range(2_000_000)]
ceros = [0] * 2_000_000
# endregion

# region: hijos
for trabajo in nada, leer_numeros, leer_ceros:
    if os.fork() == 0:
        antes = propia()
        trabajo()
        nuevos = propia() - antes
        print(trabajo.__name__, "->", nuevos, "MiB", flush=True)
        os._exit(0)
    os.wait()
# endregion
