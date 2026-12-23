class Pieza:
    def __init__(self, nombre, dentro=None):
        self.nombre = nombre
        self.dentro = dentro

    def __del__(self):
        print("se va", self.nombre)

tren = Pieza("la locomotora", Pieza("el vagón", Pieza("la caja")))
caja = tren.dentro.dentro
print("antes")
del tren
print("después, y queda", caja.nombre)
