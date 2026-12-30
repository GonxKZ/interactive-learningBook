"""El bucle de `bucle.py`, que ahora también sabe dormir."""
import heapq, time
from bucle import Futuro, esperan, lanza, listas, vigia

# region: reloj
despertadores = []        # (cuándo, número de orden, futuro), con el más próximo delante
cuantos = 0

def duerme(segundos):
    global cuantos
    cuantos += 1
    futuro = Futuro()
    heapq.heappush(despertadores, (time.monotonic() + segundos, cuantos, futuro))
    return futuro

def gira():
    while True:
        while listas:
            listas.popleft()()
        if not despertadores and not esperan:
            return
        falta = max(0, despertadores[0][0] - time.monotonic()) if despertadores else None
        for numero, _ in vigia.poll(falta):
            vigia.unregister(numero)
            esperan.pop(numero).llega(None)
        while despertadores and despertadores[0][0] <= time.monotonic():
            heapq.heappop(despertadores)[2].llega(None)
# endregion

# region: prueba
async def avisa(quien, cada):
    for vez in range(3):
        await duerme(cada)
        print(quien, vez + 1)

lanza(avisa("rápido", 0.1))
lanza(avisa("   lento", 0.25))
gira()
# endregion
