"""Las fotos pasan por tres etapas. Cada cifra es la foto que tiene cada uno en ese momento."""

import sys

# region: etapas
TARDA = {"leer": 2, "buscar": 6, "guardar": 1}
# endregion
FOTOS = 6


def pasar(buscadores):
    quien = ["leer"] + ["buscar"] * buscadores + ["guardar"]
    libre = [0] * len(quien)
    linea = [{} for _ in quien]
    fin = 0
    for foto in range(FOTOS):
        lista = 0
        for etapa in TARDA:
            cual = min((i for i, e in enumerate(quien) if e == etapa), key=lambda i: libre[i])
            empieza = max(lista, libre[cual])
            for t in range(empieza, empieza + TARDA[etapa]):
                linea[cual][t] = str(foto)
            lista = libre[cual] = fin = empieza + TARDA[etapa]
    for i, etapa in enumerate(quien):
        print(f"{etapa:8}", "".join(linea[i].get(t, "·") for t in range(fin)))
    print(f"\nacaba en {fin}, y uno solo tardaría {FOTOS * sum(TARDA.values())}")


pasar(int(sys.argv[1]))
