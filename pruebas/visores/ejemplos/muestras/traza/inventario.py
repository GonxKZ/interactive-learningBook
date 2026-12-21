"""Busca el precio de un artículo a través de dos tablas."""

PRECIOS = {"tornillo": 0.05, "tuerca": 0.03, "arandela": 0.01}
ALIAS = {"perno": "tornillo", "rosca": "tuerca"}


def nombre_real(nombre):
    return ALIAS.get(nombre, nombre)


def precio(nombre):
    return PRECIOS[nombre_real(nombre)]


def total(pedido):
    return sum(precio(nombre) * cantidad for nombre, cantidad in pedido.items())


print(f"{total({'perno': 100, 'rosca': 100}):.2f}")
print(f"{total({'perno': 100, 'clavo': 20}):.2f}")
