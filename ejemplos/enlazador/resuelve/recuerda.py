import sys

from objetos import objetos

definidos, faltan, guardados = set(), set(), {}


def mete(objeto, define, falta):
    global faltan
    print("entra", objeto)
    definidos.update(define)
    faltan = (faltan | falta) - definidos


# region: recordar
for archivo in sys.argv[1:]:
    tabla = objetos(archivo)
    if archivo.endswith(".o"):
        mete(archivo, *tabla[archivo])
    else:
        guardados.update(tabla)

while utiles := [o for o, (define, _) in guardados.items() if define & faltan]:
    mete(utiles[0], *guardados.pop(utiles[0]))
# endregion: recordar

print("faltan:", ", ".join(sorted(faltan)) or "nada")
