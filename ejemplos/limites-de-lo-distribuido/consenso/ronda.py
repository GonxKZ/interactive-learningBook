"""Tres máquinas que quieren elegir lo mismo, 0 o 1, por rondas.

Cada una espera un plazo y sigue con los mensajes que hayan llegado. El
plazo se puede acabar en mal momento, así que basta con decir a quién ha
oído cada una, y ahí cabe cualquier retraso."""

TODAS = (0, 1, 2)


# region: ronda
def propone(oido):
    """Primera mitad. El valor que ha oído dos veces, si hay alguno."""
    return next((v for v in (0, 1) if oido.count(v) >= 2), None)


def acaba(oido, desempate):
    """Segunda mitad. Su valor para la ronda siguiente, y lo que decide."""
    propuestas = [v for v in oido if v is not None]
    if not propuestas:
        return desempate, None
    valor = propuestas[0]
    return valor, valor if len(propuestas) >= 2 else None
# endregion


def ronda(valores, primera, segunda, desempate):
    """`primera[p]` y `segunda[p]` son las máquinas que `p` ha oído, ella
    incluida, en cada mitad de la ronda. Una muerta no oye a nadie."""
    dicen = {p: propone([valores[q] for q in oye])
             for p, oye in primera.items()}
    acaban = {p: acaba([dicen[q] for q in oye], desempate)
              for p, oye in segunda.items()}
    return tuple(zip(*(acaban.get(p, (valores[p], None)) for p in TODAS)))



def maneras(vivas):
    """Todas las formas de que cada viva oiga por lo menos a dos."""
    if len(vivas) == 2:
        return [{p: vivas for p in vivas}]
    pares = [[tuple(sorted((p, q))) for q in TODAS if q != p] + [TODAS]
             for p in TODAS]
    return [{0: a, 1: b, 2: c}
            for a in pares[0] for b in pares[1] for c in pares[2]]
