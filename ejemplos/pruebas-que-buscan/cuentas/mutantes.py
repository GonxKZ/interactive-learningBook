"""Estropea `cuentas.c` de una manera cada vez y mira qué pruebas se dan cuenta."""

import random
import re
import subprocess
import sys

from busca import con_bordes, modelo
from contesta import a_mano, contesta

# region: cambios
CAMBIOS = [
    (r"ckd_add", "ckd_sub"),
    (r"ckd_sub", "ckd_add"),
    (r"ckd_mul", "ckd_add"),
    (r"&r, a, b", "&r, b, a"),
    (r" == ", " != "),
    (r" && ", " || "),
    (r"INT64_MIN", "INT64_MAX"),
    (r"-1", "1"),
    (r" == 0", " == 1"),
    (r"a / b", "a % b"),
    (r"a % b", "a / b"),
    (r"    if \(.*\n", ""),  # quita la línea entera
]


def mutantes(fuente):
    """Cada sitio en el que se puede hacer cada cambio, de uno en uno."""
    fin = fuente.index("cuenta opera")
    for busca, pone in CAMBIOS:
        for m in re.finditer(busca, fuente[:fin]):
            linea = fuente.count("\n", 0, m.start()) + 1
            yield linea, m[0].strip(), pone, fuente[: m.start()] + pone + fuente[m.end() :]
# endregion


def compila(texto):
    open("mutante.c", "w").write(texto)
    subprocess.run(["clang", "-std=c23", "-O1", "-w", "mutante.c", "calcula.c", "-o", "mutante"], check=True)


azar = random.Random(1)
al_azar = [(con_bordes(azar), azar.choice("+-*/%"), con_bordes(azar)) for _ in range(5000)]
PRUEBAS = {
    "a mano": tuple(zip(*a_mano())),
    "al azar": (al_azar, [modelo(*caso) for caso in al_azar]),
}

muertos = dict.fromkeys(PRUEBAS, 0)
cuantos = 0
vivos = []
for linea, habia, pone, texto in mutantes(open(sys.argv[1]).read()):
    compila(texto)
    cuantos += 1
    ve = {quien: contesta(casos, "./mutante") != list(bien) for quien, (casos, bien) in PRUEBAS.items()}
    for quien in PRUEBAS:
        muertos[quien] += ve[quien]
    if not all(ve.values()):
        vivos.append((linea, habia, pone.strip() or "(nada)", [quien for quien in PRUEBAS if not ve[quien]]))
print(f"{cuantos} mutantes.", " ".join(f"Las pruebas {quien} matan {n}." for quien, n in muertos.items()))
for linea, habia, pone, quienes in vivos:
    print(f"línea {linea}: {habia} → {pone}. Vivo con las pruebas {' y '.join(quienes)}")
