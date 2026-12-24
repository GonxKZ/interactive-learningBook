from collections import Counter
from random import Random

from cuentas import CountMin, flujo


# region: justo
class LoJusto(CountMin):
    """Sube cada contador solo si hace falta para no quedarse corto."""
    def suma(self, clave, cuanto=1):
        nueva = self.cuenta(clave) + cuanto
        for fila, casilla in self.casillas(clave):
            fila[casilla] = max(fila[casilla], nueva)
# endregion


# region: propiedades
def comprueba(clase, veces=2000):
    azar = Random(7)
    for _ in range(veces):
        resumen = clase(azar.randint(1, 8), azar.randint(1, 4))
        de_verdad = Counter()
        for _ in range(azar.randint(0, 60)):
            clave = azar.choice("abcdefghijkl")
            resumen.suma(clave)
            de_verdad[clave] += 1
        for clave in "abcdefghijkl":
            assert resumen.cuenta(clave) >= de_verdad[clave]
# endregion


for clase in CountMin, LoJusto:
    comprueba(clase)
    print(clase.__name__, "no se queda corto en 2000 pruebas")

visitas = flujo()
de_verdad = Counter(visitas)
print("\nde más, por página")
for clase in CountMin, LoJusto:
    resumen = clase(2000, 5)
    for pagina in visitas:
        resumen.suma(pagina)
    errores = [resumen.cuenta(p) - si for p, si in de_verdad.items()]
    media = f"{sum(errores) / len(errores):.1f}".replace(".", ",")
    print(f"{clase.__name__:<10} de media {media:>5}"
          f"   la peor {max(errores):>4}")
