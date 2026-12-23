"""Un B+-Tree con páginas de 4096 bytes. Cada clave ocupa 8 y lo que la
acompaña también, así que en una página caben 255."""

from bisect import bisect_right, insort

CABEN = 255


class Nodo:
    def __init__(self, claves, hijos=None):
        self.claves, self.hijos = claves, hijos


class Arbol:
    def __init__(self, por_el_borde=False):
        self.raiz, self.por_el_borde = Nodo([]), por_el_borde
        self.paginas, self.divisiones = 1, 0

    # region: mete
    def mete(self, clave):
        """Si la raíz se ha partido, encima hace falta otra."""
        partida = self.baja(self.raiz, clave, ultimo=True)
        if partida:
            separa, derecha = partida
            self.raiz = Nodo([separa], [self.raiz, derecha])
            self.paginas += 1

    def baja(self, nodo, clave, ultimo):
        if nodo.hijos is None:
            insort(nodo.claves, clave)
        else:
            i = bisect_right(nodo.claves, clave)
            partida = self.baja(nodo.hijos[i], clave,
                                ultimo and i == len(nodo.claves))
            if partida:
                nodo.claves.insert(i, partida[0])
                nodo.hijos.insert(i + 1, partida[1])
        if len(nodo.claves) > CABEN:
            return self.parte(nodo, ultimo and nodo.claves[-1] == clave)

    def parte(self, nodo, al_final):
        """La mitad de la derecha se va a una página nueva."""
        self.paginas += 1
        self.divisiones += 1
        medio = len(nodo.claves) // 2
        if al_final and self.por_el_borde:
            medio = CABEN                       # solo se va la última
        if nodo.hijos is None:                  # la clave se copia arriba
            derecha = Nodo(nodo.claves[medio:])
            separa = derecha.claves[0]
        else:                                   # la clave se muda arriba
            separa = nodo.claves[medio]
            derecha = Nodo(nodo.claves[medio + 1:], nodo.hijos[medio + 1:])
            del nodo.hijos[medio + 1:]
        del nodo.claves[medio:]
        return separa, derecha
    # endregion

    def hojas(self):
        niveles, nivel = 1, [self.raiz]
        while nivel[0].hijos:
            nivel = [hijo for nodo in nivel for hijo in nodo.hijos]
            niveles += 1
        return niveles, nivel
