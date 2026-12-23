# region: metodos
class Cuadrado:
    def __init__(self, lado):
        self.lado = lado

    def area(self):
        return self.lado * self.lado

    def nombre(self):
        return "cuadrado"
# endregion

# region: usa
def cuenta(f):
    print(f.nombre(), "de", f.area())
# endregion

cuenta(Cuadrado(3))
