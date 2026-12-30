class Cuadrado:
    def __init__(self, lado):
        self.lado = lado

    def area(self):
        return self.lado * self.lado

def cuenta(f):
    print(f.nombre(), "de", f.area())

una = Cuadrado(3)
print("el cuadrado ya existe")
cuenta(una)
