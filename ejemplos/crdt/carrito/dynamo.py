"""Un almacén que guarda todas las versiones que no sabe ordenar."""


# region: almacen
def incluye(uno, otro):
    """Si `uno` ha visto todo lo que había visto `otro`."""
    return all(uno.get(nodo, 0) >= veces for nodo, veces in otro.items())


def junta(relojes):
    """El mayor de cada casilla."""
    nodos = {nodo for reloj in relojes for nodo in reloj}
    return {nodo: max(reloj.get(nodo, 0) for reloj in relojes)
            for nodo in sorted(nodos)}


class Almacen:
    def __init__(self):
        self.versiones = []             # parejas de carrito y reloj

    def lee(self):
        carritos = [carrito for carrito, _ in self.versiones]
        return carritos, junta([reloj for _, reloj in self.versiones])

    def escribe(self, carrito, visto, nodo):
        """`visto` es el reloj que dio la lectura de la que se parte."""
        reloj = visto | {nodo: visto.get(nodo, 0) + 1}
        self.versiones = [
            version for version in self.versiones
            if not incluye(reloj, version[1])
        ] + [(carrito, reloj)]
# endregion


def pinta(almacen):
    for carrito, reloj in almacen.versiones:
        marcas = " ".join(f"{nodo}{n}" for nodo, n in reloj.items())
        print(f"  [{marcas}]".ljust(14), ", ".join(sorted(carrito)))


if __name__ == "__main__":
    almacen = Almacen()

    # region: historia
    almacen.escribe({"libro"}, {}, "A")
    _, visto = almacen.lee()
    almacen.escribe({"libro", "lámpara"}, visto, "A")
    print("en casa, un libro y una lámpara")
    pinta(almacen)

    (carrito,), visto = almacen.lee()       # los dos aparatos leen esto
    almacen.escribe(carrito - {"libro"}, visto, "B")
    almacen.escribe(carrito | {"taza"}, visto, "C")
    print("el móvil quita el libro, y el portátil pone una taza")
    pinta(almacen)

    carritos, visto = almacen.lee()
    almacen.escribe(set.union(*carritos), visto, "A")
    print("la tienda lee los dos y los une")
    pinta(almacen)
    # endregion
