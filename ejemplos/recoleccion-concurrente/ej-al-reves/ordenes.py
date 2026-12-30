"""Marca un montón de tres objetos mientras un programa cambia dos flechas, en todos los órdenes posibles."""

FLECHAS = {"a": "c", "b": None, "c": None}  # a cada objeto le cabe una
RAICES = ("a", "b")
MUDANZA = (("b", "c"), ("a", None))  # primero b.flecha = c, y después a.flecha = None


# region: ordenes
def ordenes(flechas, grises, negros, programa, barrera, pasos=()):
    if not grises:
        yield negros, pasos
        return
    for gris in sorted(grises):
        nuevos = {flechas[gris]} - {None} - negros
        ahora = grises - {gris} | nuevos
        yield from ordenes(flechas, ahora, negros | {gris}, programa, barrera, (*pasos, f"mira {gris}"))
    if programa:
        (objeto, hacia), *resto = programa
        avisa = barrera(antes=flechas[objeto], despues=hacia)
        ahora = grises | ({avisa} - {None} - negros)
        cambio = flechas | {objeto: hacia}
        yield from ordenes(cambio, ahora, negros, resto, barrera, (*pasos, f"{objeto}→{hacia or 'nada'}"))
# endregion


# region: barreras
def ninguna(antes, despues):
    return None


def de_insercion(antes, despues):
    return despues


def de_borrado(antes, despues):
    return antes
# endregion


def prueba(titulo, programa, barrera):
    finales = list(ordenes(FLECHAS, frozenset(RAICES), frozenset(), programa, barrera))
    sin_c = [pasos for negros, pasos in finales if "c" not in negros]
    print(f"{titulo}: en {len(sin_c)} de {len(finales)} órdenes, c se queda blanco")
    return sin_c


# region: mudanza
if __name__ == "__main__":
    for barrera in (ninguna, de_insercion, de_borrado):
        for pasos in prueba(barrera.__name__, MUDANZA, barrera):
            print("   ", ", ".join(pasos))
# endregion
