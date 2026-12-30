"""Una cola, una sola condición y avisos a uno. ¿Se pueden dormir todos?

Quien entra tiene el mutex hasta que se duerme o sale, así que basta con
saber cuántos paquetes hay y cuántos duermen de cada clase.
"""


def se_paran(meten, sacan, sitios):
    vistas = pendientes = {(0, 0, 0)}  # paquetes, y dormidos de cada clase
    while pendientes:
        pendientes = {nueva for esta in pendientes
                      for nueva in siguen(*esta, meten, sacan, sitios)} - vistas
        vistas = vistas | pendientes
    return any((dm, ds) == (meten, sacan) for _, dm, ds in vistas)


# region: pasos
def siguen(hay, dm, ds, meten, sacan, sitios):
    if dm < meten:  # entra uno despierto que quiere meter
        if hay == sitios:
            yield hay, dm + 1, ds
        else:
            yield from avisa(hay + 1, dm, ds)
    if ds < sacan:  # entra uno despierto que quiere sacar
        if hay == 0:
            yield hay, dm, ds + 1
        else:
            yield from avisa(hay - 1, dm, ds)


def avisa(hay, dm, ds):  # el aviso le puede tocar a cualquiera
    if dm:
        yield hay, dm - 1, ds
    if ds:
        yield hay, dm, ds - 1
    if not dm and not ds:
        yield hay, dm, ds
# endregion


print("sitios  hilos con los que se puede parar")
for sitios in range(1, 9):
    malos = {hilos for hilos in range(2, 2 * sitios + 4)
             if any(se_paran(m, hilos - m, sitios) for m in range(1, hilos))}
    print(f"{sitios:6}  desde {min(malos)}")
