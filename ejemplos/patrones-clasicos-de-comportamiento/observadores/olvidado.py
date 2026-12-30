"""Abrir y cerrar cien veces un panel que se apunta a un lienzo."""
import gc
import weakref


# region: lienzo
class Lienzo:
    def __init__(self):
        self.observadores = []

    def apunta(self, observador):
        self.observadores.append(observador)

    def pinta(self):
        for observador in list(self.observadores):
            observador()
# endregion


# region: debil
class LienzoDebil(Lienzo):
    def apunta(self, observador):
        self.observadores.append(weakref.WeakMethod(observador))

    def pinta(self):
        for debil in list(self.observadores):
            if observador := debil():
                observador()
            else:
                self.observadores.remove(debil)
# endregion


# region: panel
class Panel:
    vivos, repintados = 0, 0

    def __init__(self, lienzo):
        Panel.vivos += 1
        self.miniatura = bytearray(100_000)
        lienzo.apunta(self.repinta)

    def repinta(self):
        Panel.repintados += 1

    def __del__(self):
        Panel.vivos -= 1
# endregion


def prueba(clase):
    lienzo = clase()
    for _ in range(100):
        panel = Panel(lienzo)
        del panel  # se cierra
    gc.collect()
    lienzo.pinta()
    print(f"{clase.__name__:12} paneles vivos {Panel.vivos:4}, "
          f"repintados con un trazo {Panel.repintados:4}")


prueba(Lienzo)
Panel.vivos = Panel.repintados = 0
prueba(LienzoDebil)
