"""Pone cada módulo en su nivel, con las dos reglas de Parnas."""
import sys

# region: leer
usa = {}
for linea in open(sys.argv[1], encoding="utf-8"):
    quien, _, de = linea.partition("usa")
    usa[quien.strip()] = [m.strip() for m in de.split(",") if m.strip()]
for de in list(usa.values()):
    for modulo in de:
        usa.setdefault(modulo, [])
# endregion


# region: ciclo
def ciclo():
    """Un camino que vuelve a donde empezó, o None."""
    for inicio in usa:
        pendientes, vistos = [[inicio]], {inicio}
        while pendientes:
            camino = pendientes.pop(0)
            for modulo in usa[camino[-1]]:
                if modulo == inicio:
                    return camino + [inicio]
                if modulo not in vistos:
                    vistos.add(modulo)
                    pendientes.append(camino + [modulo])
# endregion


# region: nivel
def nivel(modulo):
    if not usa[modulo]:
        return 0
    return 1 + max(nivel(m) for m in usa[modulo])
# endregion


# region: hace_falta
def hace_falta(modulo):
    """Todo lo que tiene que funcionar para que funcione este."""
    todo = {modulo}
    for m in usa[modulo]:
        todo |= hace_falta(m)
    return todo
# endregion


if vuelta := ciclo():
    print("No hay niveles. Hay un ciclo:")
    print("  " + " usa ".join(vuelta))
    sys.exit()

for n in range(max(map(nivel, usa)) + 1):
    print(f"nivel {n}  " + ", ".join(m for m in usa if nivel(m) == n))
print()
for modulo in usa:
    otros = sorted(hace_falta(modulo) - {modulo})
    print(f"{modulo:19}{len(otros)}  " + ", ".join(otros))
