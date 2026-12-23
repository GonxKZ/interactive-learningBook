"""Tres transacciones, y una de ellas solo lee."""
from almacen import Instantanea, InstantaneaSerializable
from sesiones import corre, cuantos_pasos, ordenes, vale


# region: recibos
def recibo():
    """Mete un recibo en el lote que está abierto."""
    lote = yield "lee", "lote"
    yield "escribe", f"recibo/{lote}/nuevo", 50


def cierre():
    """Cierra el lote y abre el siguiente."""
    lote = yield "lee", "lote"
    yield "escribe", "lote", lote + 1


def informe():
    """Suma los recibos del último lote cerrado."""
    lote = yield "lee", "lote"
    yield "busca", f"recibo/{lote - 1}/*"
# endregion


def informe_a_ciegas():
    """Lo mismo, pero el lote se lo dan ya sabido."""
    yield "busca", "recibo/7/*"


DATOS = {"lote": 7, "recibo/7/primero": 20}


def cuenta(nivel, programas):
    malas, abortan, de_mas, todas = 0, 0, 0, 0
    for orden in ordenes([cuantos_pasos(DATOS, p) for p in programas]):
        almacen = nivel(DATOS)
        sesiones, _ = corre(almacen, programas, orden)
        aborta = any(s.fin == "aborta" for s in sesiones)
        malas += not vale(DATOS, programas, almacen, sesiones)
        abortan += aborta
        if aborta:      # ¿habría acabado bien sin abortar a nadie?
            otro = Instantanea(DATOS)
            sesiones, _ = corre(otro, programas, orden)
            de_mas += vale(DATOS, programas, otro, sesiones)
        todas += 1
    return malas, abortan, de_mas, todas


for titulo, programas in (
        ("recibo y cierre", [recibo, cierre]),
        ("recibo, cierre e informe", [recibo, cierre, informe]),
        ("con el informe a ciegas", [recibo, cierre, informe_a_ciegas])):
    for nombre, nivel in (("instantánea", Instantanea),
                          ("SSI", InstantaneaSerializable)):
        malas, abortan, de_mas, todas = cuenta(nivel, programas)
        print(f"{titulo:25} {nombre:12} mal {malas:3}   aborta {abortan:4}"
              f"   de más {de_mas:4}   de {todas}")
