import glob
import os
import time

SEGUNDOS = 10
DISCO = min(n for n in os.listdir("/sys/block") if n.startswith("nvme"))


# region: leer
def leer(ruta):
    with open(ruta) as archivo:
        return archivo.read()


def ocupado():
    """Tics de procesador usados, tics en total y milisegundos de disco."""
    tics = [int(n) for n in leer("/proc/stat").split()[1:9]]
    parados = tics[3] + tics[4]
    disco = int(leer(f"/sys/block/{DISCO}/stat").split()[9])
    return sum(tics) - parados, sum(tics), disco


def espera(recurso):
    """Microsegundos con alguien esperando, de media por procesador."""
    linea = leer(f"/proc/pressure/{recurso}").splitlines()[0]
    return int(linea.split("total=")[1])


def memoria_usada():
    lineas = leer("/proc/meminfo").splitlines()
    kib = {linea.split(":")[0]: int(linea.split()[1]) for linea in lineas}
    return 1 - kib["MemAvailable"] / kib["MemTotal"]


def errores():
    """Procesos matados por falta de memoria y fallos del disco."""
    lineas = leer("/proc/vmstat").splitlines()
    memoria = dict(linea.split() for linea in lineas)["oom_kill"]
    discos = glob.glob("/sys/fs/ext4/*/errors_count")
    return ["", memoria, sum(int(leer(cual)) for cual in discos)]


# endregion


def foto():
    return ocupado(), [espera(r) for r in ("cpu", "memory", "io")]


uso_antes, cola_antes = foto()
time.sleep(SEGUNDOS)
uso, cola = foto()

usados, total, disco = (b - a for a, b in zip(uso_antes, uso))
usos = [usados / total, memoria_usada(), disco / SEGUNDOS / 1000]
colas = [(b - a) / SEGUNDOS / 1e6 for a, b in zip(cola_antes, cola)]

print(f"{'':12}{'uso':>6}{'espera':>9}{'errores':>9}")
recursos = ("procesador", "memoria", "disco")
for fila in zip(recursos, usos, colas, errores()):
    print("{:12}{:>6.0%}{:>9.0%}{:>9}".format(*fila))
