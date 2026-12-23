"""Tres máquinas que quieren elegir lo mismo, 0 o 1, por rondas.

Los mensajes llevan el número de ronda, y los que llegan tarde se tiran.
Basta con decir a quién oye cada una, y así cabe cualquier retraso."""

TODAS = (0, 1, 2)


# region: ronda
def ronda(valores, primera, segunda, desempate):
    """`primera[p]` y `segunda[p]` son las máquinas que `p` ha oído, ella
    incluida, en cada mitad de la ronda. Devuelve los valores nuevos y
    lo que decide cada una, o None."""
    propone, nuevos, decide = {}, list(valores), [None] * 3
    for p, oye in primera.items():
        oido = [valores[q] for q in oye]
        propone[p] = next((v for v in (0, 1) if oido.count(v) >= 2), None)
    for p, oye in segunda.items():
        oido = [propone[q] for q in oye]
        for v in (0, 1):
            if v in oido:
                nuevos[p] = v
            if oido.count(v) >= 2:
                decide[p] = v
        if oido.count(None) == len(oido):
            nuevos[p] = desempate(p)
    return tuple(nuevos), tuple(decide)
# endregion


def maneras(vivas):
    """Todas las formas de que cada viva oiga por lo menos a dos."""
    if len(vivas) == 2:
        return [{p: vivas for p in vivas}]
    pares = [[tuple(sorted((p, q))) for q in TODAS if q != p] + [TODAS]
             for p in TODAS]
    return [{0: a, 1: b, 2: c}
            for a in pares[0] for b in pares[1] for c in pares[2]]
