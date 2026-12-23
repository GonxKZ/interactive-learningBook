"""Un disco de mentira al que se le corta la luz en cualquier paso."""


class Corte(Exception):
    """Se ha ido la luz."""


class Disco:
    def __init__(self, archivos=None, corte=None):
        self.archivos = archivos or {}  # lo que sobrevive a un corte
        self.en_camino = []             # escrito y sin sincronizar
        self.corte, self.pasos = corte, 0

    # region: disco
    def paso(self):
        if self.pasos == self.corte:
            raise Corte(self)
        self.pasos += 1

    def escribe(self, archivo, sitio, datos):
        self.paso()
        self.en_camino.append((archivo, sitio, datos))

    def sincroniza(self, archivo):
        self.paso()
        for escritura in self.en_camino:
            if escritura[0] == archivo:
                pon(self.archivos, *escritura)
        self.en_camino = [e for e in self.en_camino if e[0] != archivo]

    def tras_el_corte(self, llegan, corte=None):
        """El disco cuando vuelve la luz. `llegan` son las escrituras en
        camino que tuvieron tiempo, que pueden ser cualesquiera."""
        archivos = {n: bytearray(b) for n, b in self.archivos.items()}
        for i in llegan:
            pon(archivos, *self.en_camino[i])
        return Disco(archivos, corte)
    # endregion

    def lee(self, archivo, sitio, cuantos):
        """Lo que ve el programa, que incluye lo que está en camino."""
        todo = self.archivos[archivo]
        for escritura in self.en_camino:
            if escritura[0] == archivo:
                todo = todo[:]
                pon({archivo: todo}, *escritura)
        return bytes(todo[sitio:sitio + cuantos])


def pon(archivos, nombre, sitio, datos):
    bytes_ = archivos[nombre]
    bytes_.extend(bytes(max(0, sitio + len(datos) - len(bytes_))))
    bytes_[sitio:sitio + len(datos)] = datos
