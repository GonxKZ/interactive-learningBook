import weakref


# region: debil
class Foto:
    def __init__(self, nombre):
        self.nombre = nombre


abiertas = weakref.WeakValueDictionary()


def abre(nombre):
    foto = abiertas.get(nombre)
    if foto is None:
        print(f"  se lee {nombre} del disco")
        foto = abiertas[nombre] = Foto(nombre)
    return foto


una = abre("cala.jpg")
otra = abre("cala.jpg")
print("es la misma:", una is otra)
del una, otra
print("quedan guardadas:", len(abiertas))
abre("cala.jpg")
# endregion
