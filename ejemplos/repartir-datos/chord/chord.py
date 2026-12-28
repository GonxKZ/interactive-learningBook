"""Buscar en un anillo en el que cada nodo solo conoce a unos pocos."""

from bisect import bisect_left


def entre(x, desde, hasta):
    """Si x cae en el arco que va de desde a hasta, sin los extremos."""
    if desde < hasta:
        return desde < x < hasta
    return x > desde or x < hasta


# region: dedos
class Chord:
    def __init__(self, bits, nodos):
        self.bits, self.nodos = bits, sorted(nodos)
        self.dedos = {n: [self.sucesor((n + 2 ** i) % 2 ** bits)
                          for i in range(bits)]
                      for n in self.nodos}

    def sucesor(self, donde):
        i = bisect_left(self.nodos, donde)
        return self.nodos[i % len(self.nodos)]
# endregion

    # region: busca
    def busca(self, clave, desde):
        """El camino, nodo a nodo. El último es el dueño de la clave."""
        camino = [desde]
        while True:
            aqui = camino[-1]
            siguiente = self.dedos[aqui][0]
            if clave == siguiente or entre(clave, aqui, siguiente):
                return [*camino, siguiente]
            camino.append(next(dedo for dedo in reversed(self.dedos[aqui])
                               if entre(dedo, aqui, clave)))
    # endregion


if __name__ == "__main__":
    pequeno = Chord(4, [0, 3, 5, 8, 11, 14])
    for nodo in pequeno.nodos:
        dedos = ", ".join(f"{(nodo + 2 ** i) % 16} -> {dedo}"
                          for i, dedo in enumerate(pequeno.dedos[nodo]))
        print(f"dedos del {nodo:2}:  {dedos}")
    camino = pequeno.busca(15, desde=3)
    print("el 3 busca la 15: ", " -> ".join(map(str, camino)))
