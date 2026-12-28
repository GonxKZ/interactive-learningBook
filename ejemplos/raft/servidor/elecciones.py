"""El líder de cinco se apaga. ¿Cuánto se tarda en tener otro?"""

import sys
from heapq import heappop, heappush
from itertools import count
from random import Random

from servidor import Servidor

VECES, TOPE = 1000, 10_000      # pruebas, y milisegundos


class Eleccion:
    def __init__(self, semilla, plazo, viaje):
        self.azar = Random(semilla)
        self.plazo, self.viaje = plazo, viaje
        self.cola, self.orden, self.ahora = [], count(), 0
        self.vivos = [Servidor(f"S{n}") for n in range(2, 6)]
        self.votos, self.avisos = {}, {}
        self.lider, self.elecciones = None, 0
        for uno in self.vivos:              # acaban de oír su último latido
            self.dentro_de(viaje(self.azar), self.otro_plazo, uno)
        self.apagado = self.azar.uniform(0, plazo[0] / 2)

    def dentro_de(self, cuanto, hacer, *con):
        heappush(self.cola, (self.ahora + cuanto, next(self.orden),
                             hacer, con))

    # region: plazo
    def otro_plazo(self, uno):
        """Cada vez que oye algo que vale, tira otro plazo al azar."""
        aviso = self.avisos[uno.nombre] = next(self.orden)
        cuanto = self.azar.uniform(*self.plazo)
        self.dentro_de(cuanto, self.vence, uno, aviso)

    def vence(self, uno, aviso):
        if self.avisos[uno.nombre] != aviso:
            return                          # ha oído algo entretanto
        uno.se_entera(uno.mandato + 1)
        uno.papel, uno.voto = "candidato", uno.nombre
        self.votos[uno.nombre] = 1          # el suyo
        self.elecciones += 1
        self.otro_plazo(uno)
        for otro in self.vivos:
            if otro is not uno:
                self.dentro_de(self.viaje(self.azar), self.pide, uno, otro,
                               uno.mandato)
    # endregion

    def pide(self, uno, otro, mandato):
        suyo, vota = otro.pide_el_voto(mandato, uno.nombre, uno.ultima())
        if vota:
            self.otro_plazo(otro)
        self.dentro_de(self.viaje(self.azar), self.contesta, uno, mandato,
                       suyo, vota)

    def contesta(self, uno, mandato, suyo, vota):
        uno.se_entera(suyo)
        if uno.papel != "candidato" or uno.mandato != mandato:
            return
        self.votos[uno.nombre] += vota
        if self.votos[uno.nombre] == 3:     # de cinco, aunque falte uno
            self.lider = uno.nombre

    def corre(self):
        while self.lider is None and self.ahora < TOPE + self.apagado:
            self.ahora, _, hacer, con = heappop(self.cola)
            hacer(*con)
        return self.ahora - self.apagado, self.elecciones


def fila(titulo, plazo, viaje, veces=VECES):
    pruebas = sorted(Eleccion(n, plazo, viaje).corre()
                     for n in range(veces))
    tiempos = [tiempo for tiempo, _ in pruebas]

    def dice(tiempo):
        return "más de 10 s" if tiempo >= TOPE else f"{tiempo:.0f} ms"
    primera = sum(cuantas == 1 for _, cuantas in pruebas) * 100 / veces
    print(f"{titulo:12}{dice(tiempos[veces // 2]):>14}"
          f"{dice(tiempos[-1]):>15}{primera:14.0f} %")


print("            la mitad tarda                  gana el primero")
print(f"{sys.argv[1]:12}      menos de    la que más     que se presenta")
if sys.argv[1] == "plazo":
    for azar in 0, 1, 5, 25, 50, 150:
        fila(f"150 a {150 + azar}", (150, 150 + azar),
             lambda azar: azar.uniform(5, 10), 100 if azar == 0 else VECES)
else:
    for ida in 1, 5, 25, 50, 100, 200:
        fila(f"{ida} a {2 * ida} ms", (150, 300),
             lambda azar, ida=ida: azar.uniform(ida, 2 * ida))
