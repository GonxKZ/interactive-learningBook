"""Dado un dibujo de quién lee y cuándo, dice desde dónde se puede liberar."""
import sys

# region: dibujo
DIBUJO = """
Ana       ..[=====]......[====]..
Blas      [==].....[==]..........
Carla     ....[============].....
Diego     ..........[====].......
retirado  ......^
"""
# endregion


# region: cuenta
def lecturas(linea):
    """Dónde empieza y dónde acaba cada lectura de una línea del dibujo."""
    abre = [i for i, c in enumerate(linea) if c == "["]
    cierra = [i for i, c in enumerate(linea) if c == "]"]
    return list(zip(abre, cierra))


def a_quien_se_espera(todas, retirado):
    """Las lecturas que ya habían empezado y todavía no habían acabado."""
    return [(ini, fin) for ini, fin in todas if ini <= retirado <= fin]
# endregion


dibujo = open(sys.argv[1], encoding="utf8").read() if len(sys.argv) > 1 else DIBUJO
*hilos, (_, marca) = [linea.split() for linea in dibujo.strip().splitlines()]
retirado = marca.index("^")
fin = retirado
for nombre, linea in hilos:
    suyas = a_quien_se_espera(lecturas(linea), retirado)
    fin = max([fin, *(f for _, f in suyas)])
    print(f"{nombre:<10}{linea}{'  se le espera hasta ' + str(suyas[0][1]) if suyas else ''}")
print(f"{'periodo':<10}{' ' * retirado}^{'~' * (fin - retirado - 1)}^  del {retirado} al {fin}")
