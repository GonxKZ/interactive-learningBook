"""Cuántas veces hay que puntuar una máquina para colocar lo mismo."""

import random

from colocar import CPU, MEMORIA, PUNTOS, cabe, quedaria

MAQUINAS = 1000
TRABAJOS = [(60, 0.5, 2.0), (200, 1.0, 1.5), (40, 4.0, 24.0),
            (300, 0.2, 0.5), (100, 2.0, 12.0), (300, 0.5, 4.0)]
puntos = PUNTOS["apretando"]


# region: planifica
def planifica(recuerda, juntas, bastantes):
    """`recuerda` guarda los puntos de cada máquina hasta que cambia,
    `juntas` trata igual a las tareas de un trabajo, que piden lo mismo,
    y con `bastantes` se para al encontrar ese número de máquinas."""
    azar = random.Random(34)
    maquinas = [[CPU, MEMORIA] for _ in range(MAQUINAS)]
    cuentas, sabidos = 0, {}
    for trabajo, (cuantas, *pide) in enumerate(TRABAJOS):
        for numero in range(cuantas):
            clase = trabajo if juntas else (trabajo, numero)
            orden = azar.sample(range(MAQUINAS), MAQUINAS)
            valen = []
            for cual in orden:
                if not recuerda or (cual, clase) not in sabidos:
                    cuentas += 1
                    libre = maquinas[cual]
                    sabidos[cual, clase] = (
                        puntos(quedaria(libre, pide))
                        if cabe(libre, pide) else None
                    )
                if sabidos[cual, clase] is not None:
                    valen.append((sabidos[cual, clase], cual))
                if len(valen) == bastantes:
                    break
            _, mejor = max(valen)
            maquinas[mejor][0] -= pide[0]
            maquinas[mejor][1] -= pide[1]
            # Lo que se sabía de esa máquina ya no vale para nadie.
            for clase in {c for c in CLASES if (mejor, c) in sabidos}:
                del sabidos[mejor, clase]
    usadas = sum(m != [CPU, MEMORIA] for m in maquinas)
    return cuentas, usadas
# endregion


CLASES = list(range(len(TRABAJOS)))
print("1000 tareas de seis trabajos, en 1000 máquinas")
print(f"{'':32}{'veces que se puntúa':>20}{'máquinas usadas':>17}")
for nombre, opciones in (
    ("mirándolas todas cada vez", (False, False, None)),
    ("parando al encontrar veinte", (False, False, 20)),
    ("una vez por clase, guardándolo", (True, True, None)),
    ("las dos cosas", (True, True, 20)),
):
    cuentas, usadas = planifica(*opciones)
    miles = f"{cuentas:,}".replace(",", " ")
    print(f"{nombre:32}{miles:>20}{usadas:17}")
