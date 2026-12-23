from reproductor import APUNTA_A, RAICES

cuenta = dict.fromkeys(APUNTA_A, 0)
for objeto in RAICES + sum(APUNTA_A.values(), []):
    cuenta[objeto] += 1
print(cuenta)


# region: suelta
def suelta(objeto):
    cuenta[objeto] -= 1
    if cuenta[objeto] == 0:
        print("    se va", objeto)
        for vecino in APUNTA_A.pop(objeto):
            suelta(vecino)
# endregion


# region: historia
print("se cierra el aviso")
suelta("aviso")

print("jueves sale de la cola")
APUNTA_A["cola"].remove("jueves")
suelta("jueves")
print("    a jueves le queda", cuenta["jueves"])
# endregion
