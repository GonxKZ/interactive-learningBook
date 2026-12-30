"""Tres marcos, y qué pasa si se usa una página después de soltarla."""

import os

from lector import PAGINA, Archivo, Pagina, busca, raices


class SinMarcos(Exception):
    """Todos los marcos tienen dentro algo que alguien está usando."""


# region: marcos
class Marcos:
    def __init__(self, archivo, cuantos):
        self.archivo = archivo
        self.marcos = [bytearray(PAGINA) for _ in range(cuantos)]
        self.tabla = {}                 # página → en qué marco está
        self.usan = {}                  # página → cuántos la están usando
        self.sucias = set()

    def pide(self, pagina):
        """La fija. No se va de su marco hasta que se suelte."""
        if pagina not in self.tabla:
            self.tabla[pagina] = marco = self.hueco()
            os.preadv(self.archivo, [self.marcos[marco]],
                      (pagina - 1) * PAGINA)
        self.usan[pagina] = self.usan.get(pagina, 0) + 1
        return self.marcos[self.tabla[pagina]]

    def suelta(self, pagina, cambiada=False):
        self.usan[pagina] -= 1
        if cambiada:
            self.sucias.add(pagina)

    def hueco(self):
        if len(self.tabla) < len(self.marcos):
            return len(self.tabla)
        for vieja in self.tabla:            # de la más antigua a la última
            if not self.usan[vieja]:
                break
        else:
            raise SinMarcos
        marco = self.tabla.pop(vieja)
        if vieja in self.sucias:            # primero hay que escribirla
            os.pwrite(self.archivo, self.marcos[marco],
                      (vieja - 1) * PAGINA)
            self.sucias.remove(vieja)
        return marco
# endregion


archivo = Archivo("reservas.db")
busca(archivo, raices(archivo)["reservas"], 738214)
hoja, otras = archivo.leidas[-1], (4000, 5000, 6000)


def tercera(marco):
    pagina = Pagina(marco, 0)
    numero, donde = pagina.celda(3)
    return numero, *pagina.fila(donde)[1:4]


# region: prueba
marcos = Marcos(archivo.abierto, 3)
marco = marcos.pide(hoja)
marcos.suelta(hoja)                     # demasiado pronto
print("Es la  ", *tercera(marco))
for otra in otras:
    marcos.pide(otra)
    marcos.suelta(otra)
print("Y ahora", *tercera(marco))

marcos = Marcos(archivo.abierto, 3)
marco = marcos.pide(hoja)
for otra in otras:
    marcos.pide(otra)
    marcos.suelta(otra)
print("Fijada ", *tercera(marco))
marcos.suelta(hoja)
# endregion

try:
    for pagina in hoja, *otras:
        marcos.pide(pagina)
except SinMarcos:
    print("Con las tres fijadas no cabe la", pagina)
