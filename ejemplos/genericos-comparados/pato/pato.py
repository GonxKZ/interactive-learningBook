class Pila[T]:
    def __init__(self) -> None:
        self.datos: list[T] = []

    def meter(self, x: T) -> None:
        self.datos.append(x)


def maximo[T](p: Pila[T]) -> T:
    m = p.datos[0]
    for x in p.datos:
        if x > m:
            m = x
    return m


class Talla:
    orden = ["S", "M", "L", "XL"]

    def __init__(self, letra: str) -> None:
        self.letra = letra

    def __gt__(self, otra: "Talla") -> bool:
        return self.orden.index(self.letra) > self.orden.index(otra.letra)


camisetas = Pila[int]()
for letra in ["M", "XL", "S"]:
    camisetas.meter(Talla(letra))
print(maximo(camisetas).letra)
print(Pila.meter.__annotations__)
