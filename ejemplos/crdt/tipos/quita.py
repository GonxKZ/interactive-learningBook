"""Una lista de permisos en la que gana quien quita."""

from random import Random

from conjuntos import ConEtiquetas, a_la_vez, se_quita, se_repone
from propiedades import PROPIEDADES, cambia_conjunto, tres_copias


# region: quita
class GanaQuitar:
    """Se etiquetan los borrados, y poner anula los que se ven."""
    def __init__(self, copia):
        self.copia, self.numero = copia, 0
        self.puesto, self.quitado, self.anulados = set(), set(), set()

    def pon(self, cosa):
        self.puesto.add(cosa)
        self.anulados |= {e for una, e in self.quitado if una == cosa}

    def quita(self, cosa):
        self.numero += 1
        self.quitado.add((cosa, (self.copia, self.numero)))

    def tiene(self, cosa):
        return cosa in self.puesto and all(
            e in self.anulados for una, e in self.quitado if una == cosa
        )

    def estado(self):
        return self.puesto, self.quitado, self.anulados

    def mezcla(self, otro):
        self.puesto |= otro.puesto
        self.quitado |= otro.quitado
        self.anulados |= otro.anulados
# endregion


print("                   se quita  se repone  a la vez")
for nombre, tipo in (("gana quien pone", ConEtiquetas),
                     ("gana quien quita", GanaQuitar)):
    fila = [pregunta(tipo("a"), tipo("b"))
            for pregunta in (se_quita, se_repone, a_la_vez)]
    print(f"{nombre:18}{fila[0]:>9}{fila[1]:>11}{fila[2]:>10}")

azar = Random(9)
trios = [tres_copias(azar, GanaQuitar, cambia_conjunto)
         for _ in range(1000)]
for nombre, cumple in PROPIEDADES.items():
    print(f"{nombre}: {sum(not cumple(*trio) for trio in trios)} fallos")
