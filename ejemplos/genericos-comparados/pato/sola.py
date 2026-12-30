class Pila[T]:
    def __init__(self) -> None:
        self.datos: list[T] = []

    def meter(self, x: T) -> None:
        self.datos.append(x)


notas = Pila[int]()
notas.meter("nueve")
print(notas.datos[0] * 2)
