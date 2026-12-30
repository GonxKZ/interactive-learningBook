class Pila[T]:
    def __init__(self):
        self.datos = []
    def meter(self, x: T):
        self.datos.append(x)
class Persona:
    def __init__(self, nombre: str, edad: int):
        self.nombre, self.edad = nombre, edad
pilas = [Pila[int](), Pila[float](), Pila[str](), Pila[Persona]()]
for i in range(4):
    for j in range(i + 1, 4):
        print(i, j, "mismo" if type(pilas[i]).meter is type(pilas[j]).meter else "otro",
              "misma" if type(pilas[i]) is type(pilas[j]) else "otra")
print("se llama", type(pilas[0]).__name__)
print("lleva apuntado", pilas[0].__orig_class__)
