class Pila[T]:
    def __init__(self):
        self.datos = []
    def meter(self, x: T):
        self.datos.append(x)
    def ultimo(self) -> T:
        return self.datos[-1]
p = Pila[NUMERO]()
p.meter(7)
p.meter("nueve")
print("dentro hay", len(p.datos))
print(p.ultimo() + 1)
