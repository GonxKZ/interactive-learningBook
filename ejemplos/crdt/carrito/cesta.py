"""El carrito rehecho con etiquetas, y mandando lo que se hace."""

from itertools import count

etiquetas = count(1)


# region: cesta
class Cesta:
    """Cada línea es un libro, cuántos y una etiqueta sin repetir."""
    def __init__(self):
        self.lineas = set()

    def pon(self, libro, cuantos):
        """La línea nueva sustituye a las que se ven desde aquí."""
        nueva = (libro, cuantos, next(etiquetas))
        return self.recibe({nueva}, self.de(libro))

    def quita(self, libro):
        return self.recibe(set(), self.de(libro))

    def recibe(self, nuevas, vistas):
        self.lineas = (self.lineas - vistas) | nuevas
        return nuevas, vistas              # lo que hay que mandar

    def de(self, libro):
        return {linea for linea in self.lineas if linea[0] == libro}

    def cuantos(self, libro):
        return sum(cuantos for _, cuantos, _ in self.de(libro))
# endregion


def juntas(hechas_a, hechas_b, a, b):
    for hecha in hechas_a:
        b.recibe(*hecha)
    for hecha in hechas_b:
        a.recibe(*hecha)
    assert a.lineas == b.lineas
    libros = sorted({libro for libro, _, _ in a.lineas})
    return ", ".join(f"{a.cuantos(uno)} {uno}" for uno in libros)


def empieza(*libros):
    a, b = Cesta(), Cesta()
    for libro, cuantos in libros:
        b.recibe(*a.pon(libro, cuantos))
    return a, b


if __name__ == "__main__":
    a, b = empieza(("Quijote", 1), ("Celestina", 1))
    print("el móvil quita el Quijote, y el portátil pone el Lazarillo:")
    print("  ", juntas([a.quita("Quijote")], [b.pon("Lazarillo", 1)],
                       a, b))

    a, b = empieza(("Quijote", 1))
    print("los dos ponen que quieren 3 Quijotes:")
    print("  ", juntas([a.pon("Quijote", 3)], [b.pon("Quijote", 3)], a, b))

    a, b = empieza(("Quijote", 2))
    print("tenía 2 y quiere 5, y se llama con la diferencia:")
    print("  ", juntas([a.pon("Quijote", 5 - 2)], [], a, b))
    a, b = empieza(("Quijote", 2))
    print("se llama con los que quiere:")
    print("  ", juntas([a.pon("Quijote", 5)], [], a, b))
