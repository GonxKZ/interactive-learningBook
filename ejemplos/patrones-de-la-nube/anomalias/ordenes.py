"""Dos sagas a la vez, en todos los órdenes en que se pueden mezclar."""

from copy import deepcopy


# region: ordenes
def ordenes(datos, sagas):
    """Da un paso de cada saga que no haya acabado, por todos los caminos."""
    vivas = [i for i, saga in enumerate(sagas) if saga]
    if not vivas:
        yield datos
    for i in vivas:
        despues, resto = deepcopy(datos), list(sagas)
        paso, *quedan = sagas[i]
        siguen = paso(despues)
        if siguen is NO_AUN:
            continue
        resto[i] = quedan if siguen is None else siguen
        yield from ordenes(despues, resto)
# endregion


NO_AUN = object()                    # ese paso tiene que esperar


# region: sucia
def ana_aparta(d):
    if d["libres"] == 0:
        return []                    # se le ha adelantado Bea
    d["libres"] -= 1


def ana_no_paga(d):
    return [ana_suelta]              # su tarjeta no tiene saldo


def ana_suelta(d):
    d["libres"] += 1


def bea_aparta(d):
    if d["libres"] == 0:
        d["a bea"] = "no quedan"
    else:
        d["libres"] -= 1
# endregion


# region: cerrojo-semantico
def ana_aparta_y_avisa(d):
    d["en el aire"] = d["libres"] > 0
    return ana_aparta(d)


def ana_paga(d):
    d["en el aire"] = False


def ana_suelta_y_avisa(d):
    d["libres"] += 1
    d["en el aire"] = False


def bea_aparta_o_espera(d):
    if d["en el aire"]:
        return NO_AUN                # puede quedar libre
    return bea_aparta(d)
# endregion


# region: perdida
def lee_total(quien):
    def paso(d):
        d[quien] = d["total"]
    return paso


def escribe_total(quien, cuanto):
    def paso(d):
        d["total"] = d[quien] + cuanto
    return paso


def suma(cuanto):
    def paso(d):
        d["total"] += cuanto
    return paso
# endregion


# region: no-repetible
def dice_precio(d):
    d["dicho"] = d["precio"]


def cobra_precio(d):
    d["cobrado"] = d["precio"]


def cobra_si_es_el_mismo(d):
    if d["precio"] != d["dicho"]:
        return [dice_precio, cobra_si_es_el_mismo]
    d["cobrado"] = d["precio"]


def sube_precio(d):
    d["precio"] = 90
# endregion


UN_ASIENTO = {"libres": 1, "en el aire": False, "a bea": ""}
BILLETE = {"total": 100}
PRECIO = {"precio": 60}


def asiento_mal(d):
    """Vendido dos veces, o vacío después de decirle a Bea que no."""
    return d["libres"] < 0 or (d["libres"] > 0 and d["a bea"] != "")


CASOS = [
    ("lectura sucia", UN_ASIENTO,
     [ana_aparta, ana_no_paga], [bea_aparta], asiento_mal),
    ("  con cerrojo semántico", UN_ASIENTO,
     [ana_aparta_y_avisa, lambda d: [ana_suelta_y_avisa]],
     [bea_aparta_o_espera], asiento_mal),
    ("  y si Ana paga", UN_ASIENTO,
     [ana_aparta_y_avisa, ana_paga], [bea_aparta_o_espera], asiento_mal),
    ("  cobrando antes", UN_ASIENTO,
     [lambda d: []], [bea_aparta], asiento_mal),
    ("actualización perdida", BILLETE,
     [lee_total("maleta"), escribe_total("maleta", 30)],
     [lee_total("asiento"), escribe_total("asiento", 12)],
     lambda d: d["total"] != 142),
    ("  sumando", BILLETE, [suma(30)], [suma(12)],
     lambda d: d["total"] != 142),
    ("lectura no repetible", PRECIO,
     [dice_precio, cobra_precio], [sube_precio],
     lambda d: d["cobrado"] != d["dicho"]),
    ("  volviendo a leer", PRECIO,
     [dice_precio, cobra_si_es_el_mismo], [sube_precio],
     lambda d: d["cobrado"] != d["dicho"]),
]

print(f"{'':26}{'órdenes':>8}{'mal':>5}")
for nombre, datos, una, otra, mal in CASOS:
    finales = list(ordenes(datos, [una, otra]))
    print(f"{nombre:26}{len(finales):8}{sum(map(mal, finales)):5}")
