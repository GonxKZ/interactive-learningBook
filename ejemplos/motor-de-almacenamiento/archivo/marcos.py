"""Maneras de elegir qué página se echa de la memoria. Todas saben decir
dos cosas, que se ha usado una página y a cuál le toca irse."""

from collections import OrderedDict


# region: lru
class LRU:
    """Se va la que lleva más tiempo sin usarse."""

    def __init__(self, cuantos):
        self.orden = OrderedDict()

    def usa(self, pagina):
        self.orden[pagina] = True
        self.orden.move_to_end(pagina)

    def echa(self):
        return self.orden.popitem(last=False)[0]
# endregion


# region: clock
class Clock:
    """Los marcos, en círculo. Al usar uno se le pone una marca. La
    manecilla va quitando marcas, y echa al primero que no la tenga."""

    def __init__(self, cuantos):
        self.marcos, self.marcada = [], {}
        self.manecilla, self.cuantos = 0, cuantos

    def usa(self, pagina):
        if pagina not in self.marcada:
            if len(self.marcos) < self.cuantos:
                self.marcos.append(pagina)
            else:
                self.marcos[self.manecilla] = pagina
                self.avanza()
        self.marcada[pagina] = True

    def avanza(self):
        self.manecilla = (self.manecilla + 1) % self.cuantos

    def echa(self):
        while self.marcada[self.marcos[self.manecilla]]:
            self.marcada[self.marcos[self.manecilla]] = False
            self.avanza()
        pagina = self.marcos[self.manecilla]
        del self.marcada[pagina]
        return pagina
# endregion


# region: lru2
class LRU2:
    """Se mira cuándo fue el penúltimo uso. Las que solo se han usado una
    vez no lo tienen, y se van primero, de la más vieja a la más nueva."""

    recuerda = False            # cuándo se usaron las que ya no están

    def __init__(self, cuantos):
        self.una, self.dos = LRU(cuantos), OrderedDict()
        self.ultimo, self.ahora = {}, 0

    def usa(self, pagina):
        self.ahora += 1
        if pagina in self.ultimo:
            self.una.orden.pop(pagina, None)
            self.dos[pagina] = self.ultimo[pagina]
        else:
            self.una.usa(pagina)
        self.ultimo[pagina] = self.ahora

    def echa(self):
        if self.una.orden:
            pagina = self.una.echa()
        else:
            pagina = min(self.dos, key=self.dos.get)
            del self.dos[pagina]
        if not self.recuerda:
            del self.ultimo[pagina]
        return pagina
# endregion


class LRU2QueRecuerda(LRU2):
    recuerda = True


# region: listas
class DosListas:
    """Las nuevas entran en la lista de paso, y solo se echa de ahí. La
    que se vuelve a usar estando de paso se queda en la otra."""

    def __init__(self, cuantos):
        self.de_paso, self.fijas = LRU(cuantos), LRU(cuantos)
        self.caben = cuantos * 5 // 8

    def usa(self, pagina):
        if pagina in self.fijas.orden or pagina in self.de_paso.orden:
            self.de_paso.orden.pop(pagina, None)
            self.fijas.usa(pagina)
            if len(self.fijas.orden) > self.caben:
                self.de_paso.usa(self.fijas.echa())
        else:
            self.de_paso.usa(pagina)

    def echa(self):
        return self.de_paso.echa()
# endregion
