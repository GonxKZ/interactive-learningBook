"""Ejecuta una función con una incógnita en vez de un número, y recorre todos sus caminos."""

MENOR, MAYOR = -(2**63), 2**63 - 1


# region: simbolo
class Simbolo:
    """Un número que aún no se conoce: `por` veces la incógnita, más `mas`."""

    def __init__(self, camino, por=1, mas=0):
        self.camino, self.por, self.mas = camino, por, mas

    def __add__(self, n):
        return Simbolo(self.camino, self.por, self.mas + n)

    def __sub__(self, n):
        return self + -n

    def __mul__(self, n):
        return Simbolo(self.camino, self.por * n, self.mas * n)

    def __gt__(self, n):
        return self.camino.decide(self - n, ">")

    def __eq__(self, n):
        return self.camino.decide(self - n, "==")
# endregion


# region: resuelve
def resuelve(condiciones):
    """Un entero que las cumpla todas, o None si no hay ninguno. Cada una compara `por * x + mas` con cero."""
    desde, hasta, menos = MENOR, MAYOR, set()
    for por, mas, signo in condiciones:  # aquí `por` es siempre positivo
        justo = -mas // por  # el último entero en el que `por * x + mas` no pasa de cero
        if signo == ">":
            desde = max(desde, justo + 1)
        elif signo == "<=":
            hasta = min(hasta, justo)
        elif signo == "==":
            desde, hasta = (max(desde, justo), min(hasta, justo)) if justo * por == -mas else (1, 0)
        else:
            menos.add(justo)
    for x in sorted(range(max(desde, -9), min(hasta, 9) + 1), key=abs) or [desde, hasta]:
        if desde <= x <= hasta and x not in menos:
            return x
    return None
# endregion


CONTRARIO = {">": "<=", "==": "!="}


# region: camino
class Camino:
    def __init__(self, decidido):
        self.decidido, self.condiciones = decidido, []

    def decide(self, resta, signo):
        """Al llegar a una pregunta, sigue lo decidido. Si es nueva, contesta que sí."""
        i = len(self.condiciones)
        if i == len(self.decidido):
            self.decidido.append(True)
        si = self.decidido[i]
        self.condiciones.append((resta.por, resta.mas, signo if si else CONTRARIO[signo]))
        return si


def caminos(funcion, limite=1000):
    """Cada camino, con un número que lleva a él y lo que devuelve la función."""
    decidido = []
    while True:
        camino = Camino(decidido[:limite])
        try:
            sale = funcion(Simbolo(camino))
        except AssertionError as error:
            sale = f"FALLA: {error}"
        yield camino.condiciones, resuelve(camino.condiciones), sale
        decidido = camino.decidido
        while decidido and not decidido[-1]:
            decidido.pop()
        if not decidido:
            return
        decidido[-1] = False
# endregion
