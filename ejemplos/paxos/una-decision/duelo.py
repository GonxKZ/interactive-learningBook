"""Varios proponentes a la vez. ¿Cuánto tardan en elegir algo, y cuánto en
saberlo alguno?"""

from heapq import heappop, heappush
from itertools import count
from random import Random

from aceptador import Aceptador, que_propone

MAYORIA, MAQUINAS = 3, 5
UN_MINUTO = 60_000


class Simulacion:
    def __init__(self, cuantos, espera, semilla):
        self.azar, self.espera = Random(semilla), espera
        self.cola, self.orden, self.ahora = [], count(), 0
        self.grupo = [Aceptador() for _ in range(MAQUINAS)]
        self.aceptan, self.votos, self.intentos = {}, {}, 0
        self.elegido = self.sabido = None
        self.cuantos = cuantos
        for yo in range(cuantos):
            self.dentro_de(self.azar.uniform(0, 20), self.empieza, yo, 0)

    def dentro_de(self, cuanto, hacer, *con):
        heappush(self.cola, (self.ahora + cuanto, next(self.orden),
                             hacer, con))

    def viaje(self):
        return self.azar.uniform(5, 50)

    # region: proponente
    def empieza(self, yo, vuelta):
        """Un número que no es de nadie más, y a preguntar a todos."""
        self.intentos += 1
        intento = {"yo": yo, "vuelta": vuelta, "promesas": [],
                   "n": vuelta * self.cuantos + yo + 1, "vivo": True}
        for i in range(MAQUINAS):
            self.dentro_de(self.viaje(), self.llega, i, intento,
                           "prepara", intento["n"])

    def llega(self, i, intento, que, *datos):
        contesta = getattr(self.grupo[i], que)(*datos)
        if que == "acepta" and contesta:
            aceptan = self.aceptan.setdefault(intento["n"], set())
            aceptan.add(i)
            if len(aceptan) == MAYORIA and self.elegido is None:
                self.elegido = self.ahora       # y no lo sabe nadie
        self.dentro_de(self.viaje(), self.vuelve, i, intento, contesta,
                       self.grupo[i].prometido)

    def vuelve(self, i, intento, contesta, prometido):
        if not intento["vivo"]:
            return
        if contesta is None:            # hay otro con un número más alto
            intento["vivo"] = False
            vuelta = prometido // self.cuantos + 1
            espera = self.espera(self.azar, vuelta)
            self.dentro_de(espera, self.empieza, intento["yo"], vuelta)
        elif contesta[0] == "promete":
            intento["promesas"].append(contesta[2])
            if len(intento["promesas"]) == MAYORIA:
                valor = que_propone(intento["promesas"], intento["yo"])
                for j in range(MAQUINAS):
                    self.dentro_de(self.viaje(), self.llega, j, intento,
                                   "acepta", intento["n"], valor)
        else:
            votos = self.votos.setdefault(contesta[1], set())
            votos.add(i)
            if len(votos) == MAYORIA:
                self.sabido = self.ahora
    # endregion

    def corre(self):
        while self.sabido is None and self.ahora < UN_MINUTO:
            self.ahora, _, hacer, con = heappop(self.cola)
            hacer(*con)
        return self.elegido, self.sabido, self.intentos


# region: esperas
def enseguida(azar, vuelta):
    return 0


def un_rato(azar, vuelta):
    """Al azar, y cada vez entre más."""
    return azar.uniform(0, 100 * 2 ** min(vuelta, 6))
# endregion


def fila(cuantos, espera, titulo, veces=200):
    fin = [Simulacion(cuantos, espera, n).corre() for n in range(veces)]
    elegido, sabido, intentos = zip(*fin)

    def a_la_mitad(tiempos):
        """Lo que tarda la prueba que queda en medio."""
        return sorted(t or UN_MINUTO for t in tiempos)[veces // 2]
    print(f"{cuantos:2}  {titulo:18}{a_la_mitad(elegido):6.0f} ms"
          f"{a_la_mitad(sabido):8.0f} ms{sum(intentos) / veces:10.1f}"
          f"{elegido.count(None):11}{sabido.count(None):10}")


print("                     la mitad tarda menos   intentos  en un minuto")
print("proponen           en elegir  en saberlo             sin    sin")
print("                                                    elegir  saberlo")
fila(1, enseguida, "")
for cuantos in 2, 5, 10:
    fila(cuantos, enseguida, "vuelve enseguida")
    fila(cuantos, un_rato, "espera un rato")
