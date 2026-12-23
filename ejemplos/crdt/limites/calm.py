"""Dos preguntas sobre los mismos avisos, en todos los órdenes."""

from itertools import permutations

AVISOS = [
    ("pedido", 1), ("pedido", 2), ("pedido", 3),
    ("pagado", 1), ("pagado", 2), ("pagado", 3),
]


# region: preguntas
def pagados(avisos):
    """Solo puede crecer al llegar más avisos."""
    pedidos = {n for que, n in avisos if que == "pedido"}
    return {n for que, n in avisos if que == "pagado" and n in pedidos}


def sin_pagar(avisos):
    """Un aviso más puede hacer que algo deje de ser verdad."""
    pedidos = {n for que, n in avisos if que == "pedido"}
    return pedidos - {n for que, n in avisos if que == "pagado"}


def se_desdice(pregunta, orden):
    """Si contestando tras cada aviso hay que retirar algo dicho."""
    dicho = set()
    for cuantos in range(len(orden) + 1):
        ahora = pregunta(orden[:cuantos])
        if dicho - ahora:
            return True
        dicho = ahora
    return False
# endregion


ordenes = list(permutations(AVISOS))
print(f"seis avisos, {len(ordenes)} órdenes")
for pregunta in pagados, sin_pagar:
    veces = sum(se_desdice(pregunta, orden) for orden in ordenes)
    print(f"{pregunta.__name__:10} se desdice en {veces}")
