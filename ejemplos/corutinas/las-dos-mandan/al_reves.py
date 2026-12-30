# region: separa
def separa(texto, lista):
    palabra = ""
    for letra in texto:
        if letra == " ":
            lista.recibe(palabra)
            palabra = ""
        else:
            palabra += letra
    lista.recibe(palabra)
# endregion

# region: lista
class Lista:
    """La que lee la lista, puesta del revés para que la llamen con cada palabra."""

    def __init__(self):
        self.nombre = None                 # la palabra de antes, si aún falta su número

    def recibe(self, palabra):
        if self.nombre is None:
            self.nombre = palabra
        else:
            print(int(palabra), "de", self.nombre)
            self.nombre = None

separa("huevos 12 leche 3 pan 2", Lista())
# endregion
