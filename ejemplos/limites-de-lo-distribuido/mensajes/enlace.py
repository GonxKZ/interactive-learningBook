"""Cobrar una vez por una red que pierde mensajes."""

from collections import Counter
from itertools import product

INTENTOS = 4
PASA = ("se pierde", "se pierde el acuse", "llega todo")


# region: tienda
def cobra(pasa, reintenta, apunta, se_cae=None):
    """La tienda pide un cobro y el banco lo hace. `pasa` dice qué le
    ocurre a cada intento. Devuelve cuántas veces se ha cobrado."""
    cobros, vistos = 0, set()
    for intento, que in enumerate(pasa):
        if intento == se_cae and apunta != "en el disco":
            vistos.clear()              # el banco se reinicia
        if que != "se pierde":
            if not (apunta and "pedido 7" in vistos):
                cobros += 1
                vistos.add("pedido 7")
        if que == "llega todo" or not reintenta:
            break
    return cobros
# endregion


CASOS = [
    ("sin reintentar", False, None, False),
    ("reintentando", True, None, False),
    ("y apuntando lo ya cobrado", True, "en memoria", False),
    ("  si el banco se reinicia", True, "en memoria", True),
    ("  y lo apunta en el disco", True, "en el disco", True),
]

if __name__ == "__main__":
    print(f"{'':27}  ninguna  una vez  de más")
    for nombre, reintenta, apunta, reinicio in CASOS:
        cuenta = Counter()
        for pasa in product(PASA, repeat=INTENTOS):
            if "llega todo" not in pasa:
                continue                # la red no se calla para siempre
            for se_cae in range(1, INTENTOS) if reinicio else [None]:
                cobros = cobra(pasa, reintenta, apunta, se_cae)
                cuenta[min(cobros, 2)] += 1
        print(f"{nombre:27} {cuenta[0]:8} {cuenta[1]:8} {cuenta[2]:7}")
