"""Un aceptador que se puede apagar, y que después cumple lo que dijo."""

import json

from aceptador import Aceptador


class Disco:
    """Lo escrito se puede perder, entero o a medias, hasta que se
    sincroniza. En un archivo de verdad, sincronizar es `fsync`."""

    def __init__(self, contenido=b""):
        self.contenido, self.seguro = contenido, len(contenido)

    def escribe(self, datos):
        self.contenido += datos

    def sincroniza(self):
        self.seguro = len(self.contenido)


# region: disco
class EnDisco(Aceptador):
    """Cada cambio es una línea más. Vale la última que esté entera."""

    def __init__(self, disco):
        super().__init__()
        self.disco = disco
        for linea in disco.contenido.split(b"\n"):
            try:
                self.prometido, aceptada = json.loads(linea)
            except ValueError:
                continue            # vacía, o se quedó a medias
            # JSON no tiene tuplas, y los demás comparan con una.
            self.aceptada = tuple(aceptada) if aceptada else None
        if disco.contenido and not disco.contenido.endswith(b"\n"):
            disco.escribe(b"\n")    # que la siguiente no se le pegue

    def guarda(self):
        linea = json.dumps([self.prometido, self.aceptada]) + "\n"
        self.disco.escribe(linea.encode())
        self.disco.sincroniza()

    def prepara(self, n):
        return self.tras_guardar(super().prepara(n))

    def acepta(self, n, valor):
        return self.tras_guardar(super().acepta(n, valor))

    def tras_guardar(self, contesta):
        if contesta:
            self.guarda()
        return contesta             # hasta aquí no se entera nadie
# endregion


class ContestaAntes(EnDisco):
    """Escribe y contesta. La sincronización la deja para luego."""

    def guarda(self):
        self.disco.sincroniza()     # lo de la vez anterior
        linea = json.dumps([self.prometido, self.aceptada]) + "\n"
        self.disco.escribe(linea.encode())


MENSAJES = [("prepara", 1), ("acepta", 1, "rojo"), ("prepara", 3),
            ("acepta", 2, "azul"), ("acepta", 3, "rojo"), ("prepara", 7)]
NADA = 0, ""


# region: prueba
def prueba(clase, contenido=b"", mensajes=MENSAJES, dicho=(0, NADA),
           apagones=2):
    """Tras cada mensaje se va la luz, con lo escrito cortado en cualquier
    byte. Al volver sigue con los que faltan, y se le puede ir otra vez."""
    casos = mal = 0
    uno = clase(Disco(contenido))
    for hechos, (que, *datos) in enumerate(mensajes, 1):
        habia, antes = uno.disco.seguro, dicho
        if getattr(uno, que)(*datos):
            dicho = lo_dicho(uno)
        for corte in range(habia, len(uno.disco.contenido) + 1):
            # Con menos de lo sincronizado, es que aún no había contestado.
            debe = dicho if corte >= uno.disco.seguro else antes
            falta = len(uno.disco.contenido) - corte
            # El tamaño del archivo puede llegar al disco antes que los datos.
            for queda in {uno.disco.contenido[:corte],
                          uno.disco.contenido[:corte] + bytes(falta)}:
                vuelve = lo_dicho(clase(Disco(queda)))
                casos += 1
                if vuelve[0] < debe[0] or vuelve[1] < debe[1]:
                    mal += 1
                elif apagones > 1:
                    otros = prueba(clase, queda, mensajes[hechos:], debe,
                                   apagones - 1)
                    casos, mal = casos + otros[0], mal + otros[1]
    return casos, mal
# endregion


def lo_dicho(uno):
    return uno.prometido, uno.aceptada or NADA


if __name__ == "__main__":
    for clase in ContestaAntes, EnDisco:
        casos, mal = prueba(clase)
        print(f"{clase.__name__:14}{casos:5} casos, y en {mal:4}"
              f" olvida algo que había dicho")
