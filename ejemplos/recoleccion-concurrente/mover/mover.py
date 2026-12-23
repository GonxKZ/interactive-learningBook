"""El recolector muda un objeto mientras el programa le suma, en todos los órdenes posibles."""

from collections import Counter


# region: recolector
def copia(m):
    m["nuevo"] = m["viejo"]


def cambia_la_referencia(m):
    m["ref"] = "nuevo"


MUDAR = (copia, cambia_la_referencia)
# endregion


# region: programa
def lee_la_referencia(m):
    m["sitio"] = m["ref"]


def suma_uno(m):
    m[m["sitio"]] += 1


SUMAR = (lee_la_referencia, suma_uno) * 2
# endregion


# region: barrera
def lee_con_barrera(m):
    if m["ref"] == "viejo" and m["mudando"]:
        if m["nuevo"] is None:
            m["nuevo"] = m["viejo"]
        m["ref"] = "nuevo"
    m["sitio"] = m["ref"]


def copia_si_falta(m):
    if m["nuevo"] is None:
        m["nuevo"] = m["viejo"]


MUDAR_CON_BARRERA = (copia_si_falta, cambia_la_referencia)
SUMAR_CON_BARRERA = (lee_con_barrera, suma_uno) * 2
# endregion


# region: ordenes
def ordenes(m, recolector, programa):
    """Da lo que vale el objeto al final, por el camino que tiene el programa, en cada orden."""
    if not recolector and not programa:
        yield m[m["ref"]]
    for elegido, otro, es_programa in ((recolector, programa, False), (programa, recolector, True)):
        if elegido:
            siguiente = dict(m)
            elegido[0](siguiente)
            pasos = (otro, elegido[1:]) if es_programa else (elegido[1:], otro)
            yield from ordenes(siguiente, *pasos)
# endregion


def prueba(titulo, recolector, programa):
    memoria = {"viejo": 5, "nuevo": None, "ref": "viejo", "sitio": None, "mudando": True}
    finales = Counter(ordenes(memoria, recolector, programa))
    print(f"{titulo}:", ", ".join(f"{veces} órdenes acaban en {vale}" for vale, veces in sorted(finales.items())))


prueba("sin barrera", MUDAR, SUMAR)
prueba("con barrera", MUDAR_CON_BARRERA, SUMAR_CON_BARRERA)
