"""Un dato con dos copias y el cable cortado entre las dos."""

from historia import lee
from lineal import lineal

# region: corte
# Bea habla con la copia del sur. Con el cable cortado, el sur ve lo
# mismo en las dos historias: que le piden leer x, y nada más.
YA_ESCRITO = """
ana  x=1--
bea         x?{}--
"""
NADIE_ESCRIBE = """
bea         x?{}--
"""
# endregion

print("el sur contesta   si Ana ya escribió   si no escribió nadie")
for contesta in 0, 1:
    vale = [lineal(lee(texto.format(contesta))) is not None
            for texto in (YA_ESCRITO, NADIE_ESCRIBE)]
    print(f"{contesta:15}   {'bien' if vale[0] else 'mal':>18}"
          f"   {'bien' if vale[1] else 'mal':>21}")
print(f"{'no contesta':>15}   {'Bea espera':>18}   {'Bea espera':>21}")
