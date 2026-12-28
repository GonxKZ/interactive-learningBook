"""Tres ordenadores leen el mismo termómetro, cada uno calcula cuánto hay
que abrir una válvula y sale lo que digan dos de los tres."""

from collections import Counter
from statistics import median


def abre(grados):
    return max(0, (grados - 60) * 2)        # tanto por ciento


def vota(salidas):
    salida, veces = Counter(salidas).most_common(1)[0]
    return f"{salida} %" if veces >= 2 else "no hay dos iguales"


# region: cada-uno
def cada_uno(lecturas, estropea):
    """Cada ordenador se fía de lo que ha leído él."""
    return [estropea(n, abre(leido)) for n, leido in enumerate(lecturas)]
# endregion


# region: se-lo-cuentan
def se_lo_cuentan(lecturas, estropea):
    """Antes de calcular, cada uno les dice a los otros lo que ha leído.
    Después todos se quedan con el valor de en medio."""
    salidas = []
    for yo in range(3):
        oidas = [leido if otro == yo else estropea(otro, leido)
                 for otro, leido in enumerate(lecturas)]
        salidas.append(estropea(yo, abre(median(oidas))))
    return salidas
# endregion


def funcionan(n, valor):
    return valor


def falla_el_tercero(n, valor):
    return 7 if n == 2 else valor


print("falla              han leído      abren          sale")
for quien, lecturas, estropea in (
        ("nada", (80, 80, 80), funcionan),
        ("un ordenador", (80, 80, 80), falla_el_tercero),
        ("el termómetro", (71, 80, 93), funcionan)):
    for como in cada_uno, se_lo_cuentan:
        salidas = como(lecturas, estropea)
        leido = " ".join(map(str, lecturas))
        abren = " ".join(map(str, salidas))
        print(f"{quien if como is cada_uno else '  y se lo cuentan':19}"
              f"{leido:15}{abren:15}{vota(salidas)}")
