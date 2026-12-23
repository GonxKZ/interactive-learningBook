from reproductor import APUNTA_A, RAICES

RAICES.remove("aviso")
APUNTA_A["cola"].remove("jueves")

# region: marca
color = dict.fromkeys(APUNTA_A, "blanco")
grises = []


def pinta(objeto):
    if color[objeto] == "blanco":
        color[objeto] = "gris"
        grises.append(objeto)


for objeto in RAICES:
    pinta(objeto)
while grises:
    mirado = grises.pop()
    for vecino in APUNTA_A[mirado]:
        pinta(vecino)
    color[mirado] = "negro"
    print(f"{mirado:<13} pendientes: {', '.join(grises)}")
# endregion

# region: barre
print("se van:", *[objeto for objeto in APUNTA_A if color[objeto] == "blanco"], sep="\n    ")
# endregion
