"""Tres historias de una cola con dos hilos, dibujadas y comprobadas."""
from lineal import Operacion, en_cola, orden_valido

# region: historias
HISTORIAS = {
    "la primera": [
        Operacion(1, 0, 10, "mete", "a", None),
        Operacion(2, 4, 16, "mete", "b", None),
        Operacion(2, 20, 28, "saca", None, "b"),
        Operacion(1, 32, 40, "saca", None, "a"),
    ],
    "la segunda": [
        Operacion(1, 0, 10, "mete", "a", None),
        Operacion(2, 14, 22, "mete", "b", None),
        Operacion(2, 26, 34, "saca", None, "b"),
        Operacion(1, 30, 40, "saca", None, "a"),
    ],
    "la tercera": [
        Operacion(1, 0, 10, "mete", "a", None),
        Operacion(2, 14, 22, "mete", "b", None),
        Operacion(2, 26, 34, "saca", None, "b"),
        Operacion(1, 38, 46, "saca", None, "a"),
    ],
}
# endregion


def dice(op):
    return f"{op.que} {op.dato or op.dio or 'nada'}"


def dibuja(historia):
    for hilo in sorted({op.hilo for op in historia}):
        fila = [" "] * 48
        for op in historia:
            if op.hilo == hilo:
                hueco = op.acaba - op.empieza - 1
                raya = f"|{dice(op).center(hueco, '-')}|"
                fila[op.empieza:op.acaba + 1] = raya
        print(f"  hilo {hilo}  {''.join(fila)}".rstrip())


for nombre, historia in HISTORIAS.items():
    print(nombre)
    dibuja(historia)
    orden = orden_valido(historia, (), en_cola)
    print("  orden   ", "no hay" if orden is None
          else ", ".join(map(dice, orden)))
