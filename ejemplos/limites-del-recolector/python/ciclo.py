import gc


# region: ciclo
class Nodo:
    def __init__(self, nombre):
        self.nombre = nombre
        self.otro = None

    def __del__(self):
        print(f"  __del__ de {self.nombre}, que aún llega a {self.otro and self.otro.nombre}")


def pareja():
    a, b = Nodo("a"), Nodo("b")
    a.otro, b.otro = b, a


gc.collect()
gc.disable()
print("uno suelto")
Nodo("suelto")
print("dos que se apuntan")
pareja()
print("nadie los tiene ya, y no ha pasado nada")
print("gc.collect() encuentra", gc.collect())
# endregion
