import sys

from objetos import objetos

definidos, faltan = set(), set()


def mete(objeto, define, falta):
    global faltan
    print("entra", objeto)
    definidos.update(define)
    faltan = (faltan | falta) - definidos


# region: resolver
for archivo in sys.argv[1:]:
    tabla = objetos(archivo)
    if archivo.endswith(".o"):
        mete(archivo, *tabla[archivo])
        continue
    while utiles := [o for o, (define, _) in tabla.items() if define & faltan]:
        mete(utiles[0], *tabla.pop(utiles[0]))
# endregion: resolver

print("faltan:", ", ".join(sorted(faltan)) or "nada")
