import gc

gc.collect()
gc.disable()


# region: salva
class Nodo:
    def __init__(self, nombre):
        self.nombre = nombre
        self.otro = None

    def __del__(self):
        print(f"  __del__ de {self.nombre}")
        if self.nombre == "a":
            salvados.append(self)


def pareja():
    a, b = Nodo("a"), Nodo("b")
    a.otro, b.otro = b, a


salvados = []
pareja()
print("la primera vez recoge", gc.collect())
print("salvado", salvados[0].nombre, "y con él", salvados[0].otro.nombre)
salvados.clear()
print("la segunda vez recoge", gc.collect())
# endregion
