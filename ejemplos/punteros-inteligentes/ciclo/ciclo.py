import gc


class Nodo:
    def __init__(self, nombre):
        self.nombre = nombre

    def __del__(self):
        print("muere", self.nombre)


# region: usar
a, b = Nodo("a"), Nodo("b")
a.otro, b.otro = b, a
del a, b
print("ya no hay ningún nombre")
gc.collect()
print("ha pasado el recolector")
# endregion
