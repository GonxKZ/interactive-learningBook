# region: busca
class Clase:
    def __init__(self, padre, metodos):
        self.padre = padre
        self.metodos = metodos


def busca(clase, mensaje):
    while mensaje not in clase.metodos:
        clase = clase.padre
    return clase.metodos[mensaje]
# endregion


# region: envio
class Envio:
    """Un sitio del programa en el que se manda un mensaje."""

    def __init__(self, mensaje):
        self.mensaje = mensaje
        self.clase = None
        self.metodo = None
        self.busquedas = 0

    def manda(self, clase, objeto):
        if clase is not self.clase:
            self.busquedas += 1
            self.metodo = busca(clase, self.mensaje)
            self.clase = clase
        return self.metodo(objeto)
# endregion


FIGURA = Clase(None, {"dibuja": lambda objeto: None})
CIRCULO = Clase(FIGURA, {"area": lambda radio: 3.14159 * radio * radio})
CUADRADO = Clase(FIGURA, {"area": lambda lado: lado * lado})

circulos = [CIRCULO] * 500
cuadrados = [CUADRADO] * 500
colas = {
    "mil círculos": [CIRCULO] * 1000,
    "500 círculos y 500 cuadrados": circulos + cuadrados,
    "uno de cada": [clase for pareja in zip(circulos, cuadrados) for clase in pareja],
}
for nombre, cola in colas.items():
    envio = Envio("area")
    for clase in cola:
        envio.manda(clase, 2)
    print(f"{nombre:30} envíos: {len(cola)}   búsquedas: {envio.busquedas}")
