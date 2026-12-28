"""Dos trabajadores con el mismo encargo, porque a uno se le dio por
perdido y seguía trabajando."""

from itertools import count


# region: maestro
class Maestro:
    def __init__(self, encargos):
        self.numeros = count(1)
        self.quien = {encargo: None for encargo in encargos}
        self.hechos = {}

    def da(self, encargo):
        """Un arrendamiento nuevo, que deja sin valor al de antes."""
        self.quien[encargo] = next(self.numeros)
        return self.quien[encargo]

    def entrega(self, encargo, arrendamiento, archivo):
        if self.quien[encargo] != arrendamiento:
            return False
        self.hechos[encargo], self.quien[encargo] = archivo, None
        return True
# endregion


# region: trabaja
def dos_a_la_vez(nombres_distintos):
    maestro, disco = Maestro(["trozo 7"]), {}
    ana = maestro.da("trozo 7")
    bea = maestro.da("trozo 7")       # a Ana no se la oye
    sale = {}
    for quien, arrendamiento in ("ana", ana), ("bea", bea):
        sale[quien] = f"salida-7-{arrendamiento}" if nombres_distintos \
            else "salida-7"
        disco[sale[quien]] = f"entero, de {quien}"
    entregas = {"bea": maestro.entrega("trozo 7", bea, sale["bea"])}
    disco[sale["ana"]] = "a medias, de ana"      # Ana seguía escribiendo
    entregas["ana"] = maestro.entrega("trozo 7", ana, sale["ana"])
    return entregas, disco[maestro.hechos["trozo 7"]]
# endregion


for distintos in False, True:
    entregas, queda = dos_a_la_vez(distintos)
    print("cada uno con su archivo" if distintos else "el mismo archivo")
    for quien, vale in entregas.items():
        print(f"  entrega {quien}: {'vale' if vale else 'no vale'}")
    print(f"  lo que hay en el archivo que vale: {queda}")
