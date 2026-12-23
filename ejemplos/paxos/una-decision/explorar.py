"""Prueba todos los órdenes en que pueden llegar los mensajes.

Un mensaje que ha salido se puede entregar en cualquier momento, varias
veces o nunca. Así caben los retrasos, los repetidos y las pérdidas."""

from collections import deque
from itertools import combinations

from aceptador import Aceptador, que_propone

LETRAS = "ABCDE"
VACIO = 0, None


class Reglas:
    """Las de Paxos. Al crearlas se puede cambiar alguna."""

    def __init__(self, aceptador=Aceptador, propone=que_propone,
                 promesas=2, votos=2, olvida=False, numeros=2):
        self.aceptador, self.propone = aceptador, propone
        self.promesas, self.votos = promesas, votos
        self.olvida = olvida
        self.quiere = dict(zip(range(1, numeros + 1),
                               ("rojo", "azul", "verde")))


# region: pasos
def pasos(estado, reglas):
    """Todo lo que puede pasar a continuación."""
    memoria, enviado = estado
    for i, recuerda in enumerate(memoria):
        llegan = [("prepara", n) for n in reglas.quiere]
        llegan += [m for m in enviado if m[0] == "acepta"]
        for que, *datos in llegan:
            uno = reglas.aceptador(*recuerda)
            contesta = getattr(uno, que)(*datos)
            if contesta:
                yield (f"a {LETRAS[i]} le llega {que} "
                       + " ".join(map(str, datos)),
                       (cambia(memoria, i, (uno.prometido, uno.aceptada)),
                        enviado | {(*contesta, i)}))
        if reglas.olvida and recuerda != VACIO:
            yield (f"{LETRAS[i]} se apaga y vuelve sin memoria",
                   (cambia(memoria, i, VACIO), enviado))
    for n, mio in reglas.quiere.items():
        if any(m[:2] == ("acepta", n) for m in enviado):
            continue                    # ya ha propuesto
        promesas = [m[2:] for m in enviado if m[:2] == ("promete", n)]
        for unas in combinations(promesas, reglas.promesas):
            if len({i for _, i in unas}) < reglas.promesas:
                continue                # dos de la misma máquina no valen
            valor = reglas.propone([aceptada for aceptada, _ in unas], mio)
            quienes = "".join(sorted(LETRAS[i] for _, i in unas))
            yield (f"el {n}, con lo que le ha dicho {quienes or 'nadie'},"
                   f" propone {valor}",
                   (memoria, enviado | {("acepta", n, valor)}))
# endregion


def cambia(memoria, i, uno):
    return memoria[:i] + (uno,) + memoria[i + 1:]


def elegidos(enviado, votos):
    """Los valores que han aceptado bastantes con el mismo número."""
    quienes = {}
    for que, *datos in enviado:
        if que == "aceptada":
            n, valor, i = datos
            quienes.setdefault((n, valor), set()).add(i)
    return {valor for (_, valor), unos in quienes.items()
            if len(unos) >= votos}


# region: explora
def explora(reglas, maquinas=3):
    """Mira los estados del más cercano al más lejano, y se para en el
    primero en que se han elegido dos valores."""
    inicio = (VACIO,) * maquinas, frozenset()
    viene_de, cola = {inicio: None}, deque([inicio])
    while cola:
        estado = cola.popleft()
        if len(elegidos(estado[1], reglas.votos)) > 1:
            return len(viene_de), camino(estado, viene_de)
        for paso, otro in pasos(estado, reglas):
            if otro not in viene_de:
                viene_de[otro] = paso, estado
                cola.append(otro)
    return len(viene_de), None
# endregion


def camino(estado, viene_de):
    historia = []
    while viene_de[estado]:
        paso, estado = viene_de[estado]
        historia.append(paso)
    return historia[::-1]
