"""Lo que ocupa en Python un hilo que espera, y una corutina que espera."""

import sys
import threading

CUANTOS = 300


def residente():
    with open("/proc/self/status") as f:
        for linea in f:
            if linea.startswith("VmRSS"):
                return int(linea.split()[1]) * 1024


# region: corutina
def juega():  # un generador que se para esperando la jugada
    jugadas = 0
    while True:
        jugada = yield
        jugadas += len(jugada)


def corutinas():
    paradas = [juega() for _ in range(CUANTOS * 100)]
    for una in paradas:
        next(una)
    return paradas
# endregion


# region: hilo
def hilos(fin):
    dormidos = [threading.Thread(target=fin.wait) for _ in range(CUANTOS)]
    for uno in dormidos:
        uno.start()
    return dormidos
# endregion


antes = residente()
if sys.argv[1] == "hilos":
    fin = threading.Event()
    todos = hilos(fin)
else:
    todos = corutinas()
print(f"{sys.argv[1]}: {(residente() - antes) / len(todos) / 1000:.1f} KB cada uno")
if sys.argv[1] == "hilos":
    fin.set()
