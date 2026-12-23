"""Corta la luz en todos los pasos y mira qué queda después."""

import struct
from functools import cache
from itertools import chain, combinations, count

from disco import Corte, Disco
from motor import PAGINA, SALDOS, Motor

PAGINAS, INICIAL = 3, 100

# region: historia
HISTORIA = """
    1 suma 0 -30     2 suma 2 +50     1 suma 4 +30     3 suma 1 -10
    1 confirma       punto            2 suma 5 -50     3 suma 3 +10
    4 suma 0 +5      3 aborta         4 suma 4 -5      4 confirma
    5 suma 1 -20     5 suma 3 +20     2 confirma       6 suma 0 -40
    6 suma 5 +40     5 confirma       6 suma 2 +1
""".split()
# endregion


def ordenes():
    palabras = iter(HISTORIA)
    for palabra in palabras:
        if palabra == "punto":
            yield None, "punto", ()
        elif (que := next(palabras)) == "suma":
            cuenta, cuanto = int(next(palabras)), int(next(palabras))
            yield int(palabra), que, (cuenta, cuanto)
        else:
            yield int(palabra), que, ()


def nuevo_disco(corte=None):
    paginas = PAGINA.pack(0, *[INICIAL] * SALDOS) * PAGINAS
    # La otra mitad y la tabla solo las usan las páginas sombra.
    tabla = struct.pack(f"<{PAGINAS}Q", *range(PAGINAS))
    return Disco({"datos": bytearray(2 * paginas + tabla),
                  "registro": bytearray(48), "diario": bytearray(8),
                  "raiz": bytearray(1), "copia": bytearray(40)}, corte)


# region: trabaja
def trabaja(motor, confirmadas):
    """Hace la historia. En `confirmadas` queda lo que se ha prometido."""
    for tx, que, valores in ordenes():
        if que == "punto":
            motor.punto()
        elif que == "suma":
            motor.suma_a(tx, *valores)
        else:
            if que == "confirma":
                confirmadas["en curso"] = tx
            getattr(motor, que)(tx)
            if que == "confirma":
                confirmadas["seguras"].append(confirmadas.pop("en curso"))
# endregion


def saldos(motor):
    return [s for n in range(PAGINAS) for s in motor.pagina(n).saldos]


def esperados(confirmadas):
    """Los saldos si solo hubieran existido esas transacciones."""
    total = [INICIAL] * (PAGINAS * SALDOS)
    for tx, que, valores in ordenes():
        if que == "suma" and tx in confirmadas:
            total[valores[0]] += valores[1]
    return total


def valen(confirmadas):
    """Un corte durante `confirma` puede llegar antes o después de tiempo."""
    seguras = confirmadas["seguras"]
    yield esperados(seguras)
    if "en curso" in confirmadas:
        yield esperados([*seguras, confirmadas["en curso"]])


# region: cortes
def supervivientes(cuantas):
    """Qué escrituras en camino llegan. Si son pocas, todas las maneras."""
    todas = range(cuantas)
    if cuantas <= 4:
        return chain.from_iterable(combinations(todas, k)
                                   for k in range(cuantas + 1))
    faltando_una = [[i for i in todas if i != falta] for falta in todas]
    return [[], [*todas], *faltando_una, *[[i] for i in todas]]


def cortes(hacer):
    """Los discos que puede dejar un corte de luz mientras se hace algo."""
    for paso in count():
        try:
            hacer(paso)
        except Corte as corte:
            disco, *_ = corte.args
            for llegan in supervivientes(len(disco.en_camino)):
                yield paso, disco.tras_el_corte(llegan)
        else:
            return
# endregion


def prueba(recupera, motor=Motor, caben=2):
    """Cuenta los discos que quedan tras uno y tras dos cortes, y los que
    no vuelven a unos saldos correctos."""
    @cache
    def tras(archivos):
        """Los saldos después de recuperar, y lo que deja un corte ahí."""
        def intenta(paso=None):
            copia = {nombre: bytearray(b) for nombre, b in archivos}
            return recupera(Disco(copia, paso))
        try:
            final = saldos(intenta())
            return final, [clave(d) for _, d in cortes(intenta)]
        except Exception:  # sin alguna pieza puede no llegar ni a arrancar
            return None, []

    cuentas = [0, 0, 0, 0]
    confirmadas = {}

    def trabajo(paso):
        confirmadas.clear()
        confirmadas["seguras"] = []
        trabaja(motor(nuevo_disco(paso), caben), confirmadas)

    for _, disco in cortes(trabajo):
        buenos = [*valen(confirmadas)]
        final, siguientes = tras(clave(disco))
        cuentas[0] += 1
        cuentas[1] += final not in buenos
        cuentas[2] += len(siguientes)
        cuentas[3] += sum(tras(s)[0] not in buenos for s in siguientes)
    return cuentas


def clave(disco):
    return tuple((n, bytes(b)) for n, b in disco.archivos.items())
