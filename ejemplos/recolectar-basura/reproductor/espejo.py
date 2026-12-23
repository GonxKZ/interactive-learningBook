from reproductor import APUNTA_A, RAICES


# region: recorre
def recorre(pendientes, cuenta, suma, da_el_paso):
    while pendientes:
        objeto = pendientes.pop()
        cuenta[objeto] += suma
        if cuenta[objeto] == da_el_paso:
            pendientes.extend(APUNTA_A[objeto])
    return cuenta
# endregion


def todas_las_flechas():
    cuenta = dict.fromkeys(APUNTA_A, 0)
    for objeto in RAICES + sum(APUNTA_A.values(), []):
        cuenta[objeto] += 1
    return cuenta


# region: los-dos
antes = todas_las_flechas()
RAICES.remove("aviso")
APUNTA_A["cola"].remove("jueves")

trazando = recorre(list(RAICES), dict.fromkeys(APUNTA_A, 0), +1, 1)
contando = recorre(["aviso", "jueves"], antes, -1, 0)
# endregion

print(f"{'':<13} trazando  contando")
for objeto in APUNTA_A:
    raya = "  <" if trazando[objeto] != contando[objeto] else ""
    print(f"{objeto:<13} {trazando[objeto]:>8}  {contando[objeto]:>8}{raya}")
