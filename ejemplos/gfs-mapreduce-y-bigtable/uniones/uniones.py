"""La misma pregunta en cuatro máquinas, y las filas que cruzan la red."""

import random
from collections import Counter

MAQUINAS = 4
azar = random.Random(24)

# La tabla de hechos: (venta, producto, cliente, euros). Y dos que la
# explican: producto -> categoría y cliente -> provincia.
VENTAS = [(n, azar.randrange(500), azar.randrange(40_000),
           azar.randint(1, 90)) for n in range(200_000)]
PRODUCTOS = [(p, f"categoría {p % 7}") for p in range(500)]
CLIENTES = [(c, f"provincia {c % 50}") for c in range(40_000)]


def parte(tabla, columna):
    """Cada fila, a la máquina que diga el resto de esa columna."""
    trozos = [[] for _ in range(MAQUINAS)]
    for fila in tabla:
        trozos[fila[columna] % MAQUINAS].append(fila)
    return trozos


# region: mueve
def a_todas(trozos):
    """Difundir. Cada máquina manda lo suyo a las demás."""
    entera = [fila for trozo in trozos for fila in trozo]
    return [entera] * MAQUINAS, len(entera) * (MAQUINAS - 1)


def redistribuye(trozos, columna):
    """Cada fila a la máquina de su clave. Las que ya están no viajan."""
    nuevos, viajan = [[] for _ in range(MAQUINAS)], 0
    for aqui, trozo in enumerate(trozos):
        for fila in trozo:
            alla = fila[columna] % MAQUINAS
            nuevos[alla].append(fila)
            viajan += alla != aqui
    return nuevos, viajan
# endregion


# region: une
def une(ventas, otra, columna):
    """En cada máquina, con lo que hay en ella. Al final se juntan."""
    total = Counter()
    for suyas, explican in zip(ventas, otra):
        nombre = dict(explican)
        for venta in suyas:
            if venta[columna] in nombre:
                total[nombre[venta[columna]]] += venta[3]
    return total
# endregion


def ensena(caso, viajan, total, bueno):
    print(f"{caso:46}{viajan:8}   {'bien' if total == bueno else 'MAL'}")


def main():
    por_venta = parte(VENTAS, 0)
    por_producto = une([VENTAS], [PRODUCTOS], 1)
    por_provincia = une([VENTAS], [CLIENTES], 2)
    print(f"{'ventas por categoría':46}{'viajan':>8}")
    ensena("  los productos están en todas",
           0, une(por_venta, [PRODUCTOS] * MAQUINAS, 1), por_producto)
    ensena("  las dos partidas por el producto",
           0, une(parte(VENTAS, 1), parte(PRODUCTOS, 0), 1), por_producto)
    todas, viajan = a_todas(parte(PRODUCTOS, 0))
    ensena("  las ventas por su número, y difundir la otra",
           viajan, une(por_venta, todas, 1), por_producto)
    ensena("  lo mismo, sin mover nada",
           0, une(por_venta, parte(PRODUCTOS, 0), 1), por_producto)
    print("ventas por provincia")
    # Los clientes están partidos en cuatro tandas seguidas.
    clientes = [CLIENTES[n:n + 10_000] for n in range(0, 40_000, 10_000)]
    todas, viajan = a_todas(clientes)
    ensena("  difundir los clientes", viajan, une(por_venta, todas, 2),
           por_provincia)
    unas, van = redistribuye(por_venta, 2)
    otras, vienen = redistribuye(clientes, 0)
    ensena("  redistribuir las dos", van + vienen, une(unas, otras, 2),
           por_provincia)


main()
