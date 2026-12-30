"""Doscientas fotos llegan a la vez, y a cada una hay que hacerle las
versiones pequeñas."""

from collections import deque

REDUCIR = 500                # milisegundos de procesador por foto
GUARDAR = 20                 # y lo que cuesta dejar la grande en el disco
OBREROS = 10


# region: sin_cola
def sin_cola(llegan):
    """Quien sube la foto espera a que esté todo hecho."""
    libres, esperas = [0] * OBREROS, []
    for llega in llegan:
        empieza = max(llega, min(libres))
        acaba = empieza + GUARDAR + REDUCIR
        libres[libres.index(min(libres))] = acaba
        esperas.append(acaba - llega)
    return esperas, esperas
# endregion


# region: con_cola
def con_cola(llegan):
    """Se guarda, se apunta en la cola y se contesta con un número."""
    cola, contesta = deque(), []
    for numero, llega in enumerate(llegan):
        cola.append((llega + GUARDAR, numero))
        contesta.append(GUARDAR)
    libres, listas = [0] * OBREROS, []
    while cola:
        desde, numero = cola.popleft()
        acaba = max(desde, min(libres)) + REDUCIR
        libres[libres.index(min(libres))] = acaba
        listas.append(acaba - llegan[numero])
    return contesta, listas
# endregion


def segundos(espera):
    return f"{espera / 1000:.2f} s"


llegan = [n * 5 for n in range(200)]         # una cada 5 ms, un segundo
print("200 fotos en un segundo, y diez procesadores para reducirlas")
print(f"{'':12}{'le contestan a los':>20}{'están todas a los':>20}")
for nombre, manera in ("sin cola", sin_cola), ("con cola", con_cola):
    contesta, listas = manera(llegan)
    print(f"{nombre:12}{segundos(max(contesta)):>20}"
          f"{segundos(max(listas)):>20}")
