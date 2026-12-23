"""El conjunto con etiquetas, con lápidas y sin ellas."""

from copy import deepcopy
from random import Random


class ConLapidas:
    def __init__(self, copia, copias):
        self.copia, self.numero = copia, 0
        self.puesto, self.quitadas = set(), set()

    def pon(self, cosa):
        self.numero += 1
        self.puesto.add((cosa, (self.copia, self.numero)))

    def quita(self, cosa):
        self.quitadas |= {e for una, e in self.puesto if una == cosa}

    def tiene(self, cosa):
        return any(una == cosa and e not in self.quitadas
                   for una, e in self.puesto)

    def cosas(self):
        return {una for una, e in self.puesto if e not in self.quitadas}

    def guarda(self):
        return len(self.puesto) + len(self.quitadas)

    def mezcla(self, otro):
        self.puesto |= otro.puesto
        self.quitadas |= otro.quitadas


# region: sin-lapidas
class SinLapidas:
    """En `visto`, por qué número de cada copia vamos."""
    def __init__(self, copia, copias):
        self.copia, self.puesto = copia, set()
        self.visto = [0] * copias

    def pon(self, cosa):
        self.visto[self.copia] += 1
        etiqueta = (self.copia, self.visto[self.copia])
        self.puesto.add((cosa, etiqueta))

    def quita(self, cosa):
        self.puesto = {par for par in self.puesto if par[0] != cosa}

    def conoce(self, par):
        _, (copia, numero) = par
        return numero <= self.visto[copia]

    def mezcla(self, otro):
        """Lo que uno conoce y ya no tiene es que se ha quitado."""
        self.puesto = (
            self.puesto & otro.puesto
            | {par for par in self.puesto if not otro.conoce(par)}
            | {par for par in otro.puesto if not self.conoce(par)}
        )
        self.visto = [max(a, b) for a, b in zip(self.visto, otro.visto)]
# endregion

    def tiene(self, cosa):
        return any(una == cosa for una, _ in self.puesto)

    def cosas(self):
        return {una for una, _ in self.puesto}

    def guarda(self):
        return len(self.puesto)


def comparar(veces=2000, copias=3):
    """Los dos tipos hacen lo mismo, y tienen que decir lo mismo.
    La mitad de lo que se mezcla es un mensaje que llega tarde."""
    azar, distintas = Random(28), 0
    for _ in range(veces):
        unos = [ConLapidas(n, copias) for n in range(copias)]
        otros = [SinLapidas(n, copias) for n in range(copias)]
        viejos = [(b, deepcopy((unos[b], otros[b])))
                  for b in range(copias)]
        for paso in range(30):
            a, b = azar.sample(range(copias), 2)
            cosa, que = azar.choice("abc"), azar.random()
            if paso % 5 == 0:
                viejos.append((b, deepcopy((unos[b], otros[b]))))
            de, tarde = azar.choice(viejos)
            for cual, grupo in enumerate((unos, otros)):
                if que < 0.35:
                    grupo[a].pon(cosa)
                elif que < 0.6:
                    grupo[a].quita(cosa)
                elif que < 0.8 and de != a:
                    grupo[a].mezcla(tarde[cual])
                else:
                    grupo[a].mezcla(grupo[b])
            distintas += unos[a].cosas() != otros[a].cosas()
    return distintas


if __name__ == "__main__":
    print("en 60 000 pasos al azar dicen cosas distintas:", comparar())
