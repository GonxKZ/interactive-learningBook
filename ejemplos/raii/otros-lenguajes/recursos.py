# region: puerta
class Puerta:
    def __init__(self, nombre):
        self.nombre = nombre

    def __enter__(self):
        print("abre", self.nombre)
        return self

    def __exit__(self, tipo, valor, traza):
        print("cierra", self.nombre)


try:
    with Puerta("a"), Puerta("b"):
        raise RuntimeError("fallo dentro")
except RuntimeError as e:
    print("capturada:", e)
Puerta("c")
# endregion
