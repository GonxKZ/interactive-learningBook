"""Lo que se puede prometer con piezas que se rompen."""

MINUTOS = 365 * 24 * 60


# region: junta
def en_serie(*piezas):
    """Hacen falta todas."""
    total = 1.0
    for pieza in piezas:
        total *= pieza
    return total


def en_paralelo(*piezas):
    """Basta con una."""
    fallan = 1.0
    for pieza in piezas:
        fallan *= 1 - pieza
    return 1 - fallan
# endregion


def di(nombre, cuanto):
    print(f"{nombre:34}{100 * cuanto:10.4f} %"
          f"{MINUTOS * (1 - cuanto):9.1f} min al año")


di("una pieza", 0.999)
di("dos, y hacen falta las dos", en_serie(0.999, 0.999))
di("dos, y basta con una", en_paralelo(0.999, 0.999))
di("diez, y hacen falta las diez", en_serie(*[0.999] * 10))


# region: juntas
def a_la_vez(pieza, parte):
    """De lo que tumba a cada una, `parte` es algo que comparten, como
    la corriente del armario, y tumba también a la otra."""
    las_dos = (1 - pieza) * parte
    cada_una = (1 - pieza - las_dos) / (1 - las_dos)
    return en_serie(1 - las_dos, en_paralelo(*[1 - cada_una] * 2))
# endregion


print()
for parte in 0.01, 0.1, 0.5:
    di(f"dos, y {parte:4.0%} de las veces a la vez", a_la_vez(0.999, parte))
