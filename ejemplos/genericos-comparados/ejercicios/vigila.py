class Pila[T]:
    def __init__(self, clase: type[T]) -> None:
        self.clase = clase
        self.datos: list[T] = []

    def meter(self, x: T) -> None:
        if not isinstance(x, self.clase):
            quiero, viene = self.clase.__name__, type(x).__name__
            raise TypeError(f"esta pila es de {quiero}, no de {viene}")
        self.datos.append(x)


notas = Pila(int)
notas.meter(7)
try:
    notas.meter("nueve")
except TypeError as error:
    print(error)
print(notas.datos)
