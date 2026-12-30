"""El mismo índice, con cada decisión escondida en su módulo. El primero se elige al ejecutar."""
import importlib, sys

lineas = importlib.import_module(sys.argv[1])

# region: giros
def cuantos_giros(linea):
    return lineas.palabras(linea)

def giro(linea, desde):
    total = lineas.palabras(linea)
    return " ".join(lineas.palabra(linea, (desde + n) % total) for n in range(total))
# endregion

# region: orden
def en_orden():
    return sorted(giro(linea, desde)
                  for linea in range(lineas.cuantas())
                  for desde in range(cuantos_giros(linea)))
# endregion

for titulo in ["contar es difícil", "sumar es contar"]:
    lineas.guarda(titulo)
for frase in en_orden():
    print(frase)
