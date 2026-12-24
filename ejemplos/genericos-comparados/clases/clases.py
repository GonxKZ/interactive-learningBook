class Pila[T]:
    def __init__(self) -> None:
        self.datos: list[T] = []


notas = Pila[int]()
nombres = Pila[str]()
print(type(notas) is type(nombres))
print(notas.__orig_class__)
