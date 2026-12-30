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


notas = Pila[int]()
notas.meter("nueve")
notas.meter(7)
notas.meter(10)
print(maximo(notas))
