"""Quien lee y quien escribe se cruzan, y la caché se queda con lo viejo."""

from itertools import combinations


# region: pasos
def lee(mundo, suyo):
    suyo["estaba"] = mundo["cache"] is not None
    yield
    if not suyo["estaba"]:
        suyo["leido"] = mundo["base"]
        yield
        mundo["cache"] = suyo["leido"]
        yield


def escribe_y_pone(valor):
    def pasos(mundo, _):
        mundo["base"] = valor
        yield
        mundo["cache"] = valor
        yield
    return pasos


def escribe_y_borra(valor):
    def pasos(mundo, _):
        mundo["base"] = valor
        yield
        mundo["cache"] = None
        yield
    return pasos


def borra_y_escribe(valor):
    def pasos(mundo, _):
        mundo["cache"] = None
        yield
        mundo["base"] = valor
        yield
    return pasos
# endregion


# region: ordenes
def ordenes(uno, otro, pasos_de_uno, pasos_de_otro):
    """Hace a los dos en todos los órdenes posibles, y cuenta en cuántos
    la caché acaba con algo que ya no es lo que hay en la base."""
    mal = total = 0
    todos = range(pasos_de_uno + pasos_de_otro)
    for de_uno in combinations(todos, pasos_de_uno):
        mundo = {"base": "vieja", "cache": None}
        el_uno, el_otro = uno(mundo, {}), otro(mundo, {})
        for turno in todos:
            next(el_uno if turno in de_uno else el_otro, None)
        total += 1
        mal += mundo["cache"] not in (None, mundo["base"])
    return mal, total
# endregion


print("en cuántos órdenes queda en la caché algo que ya no vale")
for nombre, *como in (
    ("dos escriben, y lo ponen en la caché", escribe_y_pone("nueva"),
     escribe_y_pone("otra"), 2, 2),
    ("dos escriben, y lo borran de ella", escribe_y_borra("nueva"),
     escribe_y_borra("otra"), 2, 2),
    ("uno lee, y otro borra y escribe", lee,
     borra_y_escribe("nueva"), 3, 2),
    ("uno lee, y otro escribe y borra", lee,
     escribe_y_borra("nueva"), 3, 2),
):
    mal, total = ordenes(*como)
    print(f"{nombre:38}{mal:3} de {total}")
