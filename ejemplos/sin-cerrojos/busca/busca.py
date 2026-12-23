"""Dos hilos usan una pila con dos nodos, que se vuelven a usar. Prueba
todos los órdenes de sus pasos y mira si la historia que sale se puede
explicar. De las que no, enseña la que tiene menos cambios de hilo."""
import sys
from lineal import Operacion, en_pila, orden_valido

CON_CONTADOR = sys.argv[1:] == ["contador"]
# El último espera a los demás y saca lo que quede.
TAREAS = [["saca"], ["saca", "saca", "mete c"], ["saca", "saca"]]
FINAL = len(TAREAS) - 1


# region: pasos
# Un hilo se para en cada `yield`, que es donde otro se puede colar. `m`
# es la memoria que comparten. La cima es un nodo y cuántos cambios van.
def cas(m, vista, nodo):
    igual = m["cima"] == vista if CON_CONTADOR else m["cima"][0] == vista[0]
    if igual:
        m["cima"] = nodo, m["cima"][1] + 1
    return igual


def saca(m):
    while True:
        vista = m["cima"]
        yield
        if vista[0] is None:
            return None
        sigue = m["sig"][vista[0]]
        yield
        if cas(m, vista, sigue):
            valor = m["valor"][vista[0]]
            m["libres"].append(vista[0])
            return valor
        yield


def mete(m, valor):
    nodo = m["libres"].pop(0)
    m["valor"][nodo] = valor
    while True:
        vista = m["cima"]
        m["sig"][nodo] = vista[0]
        yield
        if cas(m, vista, nodo):
            return None
        yield
# endregion


def hilo(yo, m, reloj, historia):
    for tarea in TAREAS[yo]:
        que, _, dato = tarea.partition(" ")
        empieza = reloj[0]
        dio = yield from (saca(m) if que == "saca" else mete(m, dato))
        historia.append(Operacion(yo + 1, empieza, reloj[0], que,
                                  dato or None, dio))
        yield


# region: ejecuta
def ejecuta(orden):
    """Da los pasos en ese orden. Dice qué hilos no han acabado y lo que
    ha devuelto cada operación, con sus instantes."""
    # La pila empieza con a encima de b, en los nodos 0 y 1.
    m = {"cima": (0, 0), "sig": {0: 1, 1: None},
         "valor": {0: "a", 1: "b"}, "libres": []}
    historia, faltan = [], [len(tareas) for tareas in TAREAS]
    ahora = 0

    def hilo(yo, tareas):
        for tarea in tareas:
            que, _, dato = tarea.partition(" ")
            empieza = ahora
            dio = yield from saca(m) if que == "saca" else mete(m, dato)
            historia.append(
                Operacion(yo + 1, empieza, ahora, que, dato or None, dio))
            faltan[yo] -= 1
            yield

    hilos = [hilo(yo, tareas) for yo, tareas in enumerate(TAREAS)]
    for ahora, yo in enumerate(orden):
        next(hilos[yo])
    siguen = [yo for yo in range(FINAL) if faltan[yo]]
    while not siguen and faltan[FINAL]:
        ahora += 1
        next(hilos[FINAL])
    return siguen, historia


def ordenes(hasta=()):
    """Todos los órdenes completos, dando un paso más cada vez."""
    siguen, historia = ejecuta(hasta)
    if not siguen:
        yield hasta, historia
    for yo in siguen:
        yield from ordenes(hasta + (yo,))
# endregion


total, malas = 0, []
for orden, historia in ordenes():
    total += 1
    if orden_valido(historia, ("a", "b"), en_pila) is None:
        cambios = sum(x != y for x, y in zip(orden, orden[1:]))
        malas.append((cambios, orden, historia))
print(f"órdenes {total}, sin explicación {len(malas)}")
if malas:
    _, orden, historia = min(malas, key=lambda mala: mala[:2])
    print("pasos de cada hilo:", " ".join(str(yo + 1) for yo in orden))
    for op in historia:
        print(f"  hilo {op.hilo}: {op.que} {op.dato or op.dio or 'nada'}")
