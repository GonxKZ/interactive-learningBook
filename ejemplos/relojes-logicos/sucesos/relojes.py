"""Las marcas de Lamport, los vectores y la relación de la que salen."""

from historia import MAQUINAS


# region: lamport
def lamport(historia):
    """Un contador en cada máquina."""
    reloj, lleva, marcas = dict.fromkeys(MAQUINAS, 0), {}, []
    for maquina, que in historia:
        if que[0] == "<":
            reloj[maquina] = max(reloj[maquina], lleva[que[1:]])
        reloj[maquina] += 1
        if que[0] == ">":
            lleva[que[1:]] = reloj[maquina]
        marcas.append(reloj[maquina])
    return marcas
# endregion


# region: vectores
def vectores(historia):
    """En cada máquina, un contador para cada máquina."""
    reloj = {maquina: [0] * len(MAQUINAS) for maquina in MAQUINAS}
    lleva, marcas = {}, []
    for maquina, que in historia:
        suyo = reloj[maquina]
        if que[0] == "<":
            suyo[:] = map(max, suyo, lleva[que[1:]])
        suyo[MAQUINAS.index(maquina)] += 1
        if que[0] == ">":
            lleva[que[1:]] = tuple(suyo)
        marcas.append(tuple(suyo))
    return marcas


def menor(u, v):
    return u != v and all(x <= y for x, y in zip(u, v))
# endregion


# region: antes
def ocurre_antes(historia):
    """Los pares (a, b) en los que a ocurre antes que b."""
    pares = set()
    for b, (maquina, que) in enumerate(historia):
        for a in range(b):
            otra, cual = historia[a]
            envio = que[0] == "<" and cual == ">" + que[1:]
            if otra == maquina or envio:
                pares |= {(a, b)} | {(x, b) for x, y in pares if y == a}
    return pares
# endregion
