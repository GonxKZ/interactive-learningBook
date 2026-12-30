"""Prueba cada anomalía en cada nivel, con todas las intercalaciones."""
from escenas import ANOMALIAS
from niveles import NIVELES
from sesiones import corre, cuantos_pasos, ordenes, vale


# region: probar
def prueba(nivel, datos, programas):
    """Cuántas intercalaciones acaban mal, y de cuántas."""
    malas = todas = 0
    for orden in ordenes([cuantos_pasos(datos, p) for p in programas]):
        almacen = nivel(datos)
        sesiones, _ = corre(almacen, programas, orden)
        malas += not vale(datos, programas, almacen, sesiones)
        todas += 1
    return malas, todas
# endregion


print(" " * 23 + "".join(f"{n:>7}" for n in NIVELES) + "     de")
for nombre, (datos, programas) in ANOMALIAS.items():
    print(f"{nombre:23}", end="")
    for nivel in NIVELES.values():
        malas, todas = prueba(nivel, datos, programas)
        print(f"{malas or '-':>7}", end="")
    print(f"{todas:7}")
