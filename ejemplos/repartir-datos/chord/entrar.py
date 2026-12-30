"""Cincuenta nodos entran a la vez en un anillo de cincuenta."""

from random import Random

from chord import entre

azar = Random(5)


# region: estabiliza
class Nodo:
    def __init__(self, numero):
        self.numero, self.sigue, self.antes = numero, self, None

    def entra(self, conocido):
        self.sigue = conocido.busca(self.numero)

    def estabiliza(self):
        """Pregunta a su sucesor quién tiene delante, y se presenta."""
        otro = self.sigue.antes
        if otro and entre(otro.numero, self.numero, self.sigue.numero):
            self.sigue = otro
        self.sigue.avisa(self)

    def avisa(self, quien):
        if self.antes is None or entre(quien.numero, self.antes.numero,
                                       self.numero):
            self.antes = quien
# endregion

    def busca(self, clave):
        nodo = self
        while not (clave == nodo.sigue.numero
                   or entre(clave, nodo.numero, nodo.sigue.numero)):
            nodo = nodo.sigue
            if nodo is self:
                break
        return nodo.sigue


def estabilizado(nodos):
    for _ in range(200):
        for nodo in azar.sample(nodos, len(nodos)):
            nodo.estabiliza()


numeros = azar.sample(range(2 ** 16), 100)
viejos = [Nodo(numero) for numero in numeros[:50]]
for nodo in viejos[1:]:
    nodo.entra(viejos[0])
    estabilizado(viejos[:viejos.index(nodo) + 1])

nuevos = [Nodo(numero) for numero in numeros[50:]]
for nodo in nuevos:
    nodo.entra(viejos[0])
todos = viejos + nuevos
orden = sorted(numeros)
claves = [azar.randrange(2 ** 16) for _ in range(1000)]


def bien(clave):
    duena = next((n for n in orden if n >= clave), orden[0])
    return viejos[0].busca(clave).numero == duena


print("rondas   sucesores mal   búsquedas que dan otro nodo")
ronda = 0
while True:
    mal = sum(nodo.sigue.numero
              != orden[(orden.index(nodo.numero) + 1) % len(orden)]
              for nodo in todos)
    print(f"{ronda:6}{mal:16}{sum(not bien(una) for una in claves):21}")
    if not mal:
        break
    for nodo in azar.sample(todos, len(todos)):
        nodo.estabiliza()
    ronda += 1
