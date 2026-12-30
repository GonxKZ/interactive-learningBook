"""El algoritmo de los mensajes firmados. Un mensaje es una orden y la
lista de los que la han firmado, empezando por el comandante."""

from itertools import permutations, product

ORDENES = "atacar", "retirada"


class Prueba:
    def __init__(self, generales, traidores, rondas, elecciones):
        self.leales = [uno for uno in range(generales)
                       if uno not in traidores]
        self.traidores, self.rondas = traidores, rondas
        self.elige = iter(elecciones)
        self.firmado = set()    # lo que ha firmado de verdad un leal
        self.oidas = {uno: set() for uno in self.leales if uno != 0}

    # region: vale
    def vale(self, orden, firmas):
        """Una firma de un leal solo existe si él ha firmado eso. Los
        traidores se prestan las suyas."""
        return firmas[0] == 0 and len(set(firmas)) == len(firmas) and all(
            (orden, firmas[:lugar + 1]) in self.firmado
            for lugar, uno in enumerate(firmas) if uno in self.leales)
    # endregion

    # region: recibe
    def recibe(self, yo, orden, firmas):
        """Lo que hace un teniente leal con un mensaje bien firmado."""
        if orden in self.oidas[yo]:
            return []
        self.oidas[yo].add(orden)
        if len(firmas) == self.rondas:
            return []                       # ya no hay tiempo para más
        firmas = *firmas, yo
        self.firmado.add((orden, firmas))
        return [(otro, orden, firmas) for otro in self.oidas
                if otro not in firmas]

    def decide(self, yo):
        """Con una orden, esa. Con dos, el comandante es un traidor."""
        ordenes = self.oidas[yo]
        return min(ordenes) if len(ordenes) == 1 else "retirada"
    # endregion

    def mienten(self, ronda):
        """Todo lo que los traidores pueden mandar en una ronda. A cada
        leal le llega o no le llega."""
        cadenas = [(0, *otros) for otros in permutations(
            range(1, len(self.leales) + len(self.traidores)), ronda - 1)]
        for yo, orden in product(self.oidas, ORDENES):
            firmas = next((una for una in cadenas if yo not in una
                           and una[-1] in self.traidores
                           and self.vale(orden, una)), None)
            if firmas and next(self.elige, False):
                yield yo, orden, firmas

    def corre(self):
        correo = []
        if 0 in self.leales:
            self.firmado.add(("atacar", (0,)))
            correo = [(yo, "atacar", (0,)) for yo in self.oidas]
        for ronda in range(1, self.rondas + 1):
            correo += self.mienten(ronda)
            correo = [carta for llega in correo
                      for carta in self.recibe(*llega)]
        hacen = {self.decide(yo) for yo in self.oidas}
        return (len(hacen) == 1 if 0 in self.traidores
                else hacen == {"atacar"})


def prueba(generales, traidores, rondas):
    """Todas las elecciones de los traidores, una por una."""
    leales = generales - len(traidores)
    cuantas = 2 * (leales - (0 not in traidores)) * rondas
    historias = malas = 0
    for elecciones in product((False, True), repeat=cuantas):
        historias += 1
        malas += not Prueba(generales, traidores, rondas,
                            elecciones).corre()
    quienes = "el comandante" if 0 in traidores else "un teniente"
    if len(traidores) > 1:
        quienes += f" y {len(traidores) - 1} más"
    print(f"{generales:6}   {quienes:22}"
          f"{rondas:7}{historias:12}{malas:11}")


if __name__ == "__main__":
    print("generales   traidores            rondas   historias  salen mal")
    prueba(3, {1}, 2)
    prueba(3, {0}, 1)
    prueba(3, {0}, 2)
    prueba(4, {0, 1}, 2)
    prueba(4, {0, 1}, 3)
    prueba(5, {0, 1, 2}, 3)
    prueba(5, {0, 1, 2}, 4)
