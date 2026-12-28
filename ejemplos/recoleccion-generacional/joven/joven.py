# Un montón con objetos viejos y nuevos. De cada uno solo interesa a quién apunta.
viejos = {"lista": ["ana", None], "config": ["idioma"], "idioma": [], "ana": []}
nuevos = {}
raices = ["lista", "config"]
recordados = set()


# region: escribe
def escribe(objeto, hueco, valor, con_barrera):
    """objeto.hueco = valor"""
    if objeto in viejos:
        viejos[objeto][hueco] = valor
        if con_barrera and valor in nuevos:
            recordados.add(objeto)
    else:
        nuevos[objeto][hueco] = valor
# endregion


# region: recoge
def recoge_lo_nuevo():
    """Se queda con lo nuevo que se alcanza, y no recorre lo viejo."""
    por_mirar = [quien for quien in raices if quien in nuevos]
    for viejo in recordados:
        por_mirar += viejos[viejo]
    siguen = {}
    while por_mirar:
        quien = por_mirar.pop()
        if quien in nuevos and quien not in siguen:
            siguen[quien] = nuevos[quien]
            por_mirar += nuevos[quien]
    return siguen
# endregion


for con_barrera in (True, False):
    recordados.clear()
    # region: programa
    nuevos = {"bea": ["foto"], "foto": [], "suma": []}
    raices = ["lista", "config", "suma"]
    escribe("lista", 1, "bea", con_barrera)  # la única referencia a bea está en lista
    raices.remove("suma")
    siguen = recoge_lo_nuevo()
    # endregion
    print("con barrera" if con_barrera else "sin barrera")
    print("  recordados:", sorted(recordados))
    print("  siguen:    ", sorted(siguen))
    print("  lista apunta a", viejos["lista"], "" if "bea" in siguen else "y bea ya no existe")
