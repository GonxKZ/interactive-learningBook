"""Un consumidor que se equivocó y vuelve atrás, y otro que llega tarde."""

from registro import llena

particion, sitios = llena("ventas-0")


def recorre(particion, sitio, que_hace):
    total = 0
    while True:
        mensajes, sitio = particion.lee(sitio)
        if not mensajes:
            return total, sitio
        total += sum(que_hace(texto) for _, texto in mensajes)


# region: atras
def mal(texto):
    return int(texto.split()[1][:-1])  # suma el número de la venta


def bien(texto):
    return int(texto.split()[2])  # suma los euros


print("con el fallo:", *recorre(particion, 0, mal))
print("arreglado, y otra vez desde el 0:", *recorre(particion, 0, bien))
# endregion

particion.caduca(1)
print("\npasan los días y se borra el primer archivo")
try:
    recorre(particion, 0, bien)
except LookupError as motivo:
    print("quien no había leído nada:", motivo)
