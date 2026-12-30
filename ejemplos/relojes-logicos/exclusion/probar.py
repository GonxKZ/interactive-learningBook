"""Todas las maneras de mezclar los pasos de tres procesos que piden."""

from itertools import permutations

from reparto import (ACABO, LIBRE, USA, le_toca, nuevo, pedir, recibir,
                     soltar)


def enviar(canales, yo, mensaje, a=None):
    return tuple(
        (*cola, mensaje) if de == yo and otro != yo and a in (None, otro)
        else cola for (de, otro), cola in canales)


def pasos(estado, pares, en_orden, sin_mirar):
    """Todo lo que puede pasar ahora."""
    procesos, colas = estado
    canales = list(zip(pares, colas))

    def con(yo, p, colas=colas):
        return (*procesos[:yo], p, *procesos[yo + 1:]), colas

    for yo, p in enumerate(procesos):
        if p.fase == LIBRE:
            p, mensaje = pedir(p, yo)
            yield con(yo, p, enviar(canales, yo, mensaje))
        elif p.fase == USA:
            p, mensaje = soltar(p, yo)
            yield con(yo, p, enviar(canales, yo, mensaje))
        elif le_toca(p, yo) or (sin_mirar and primera(p, yo)):
            yield con(yo, p._replace(fase=USA))
    for n, ((de, yo), cola) in enumerate(canales):
        for i in range(min(len(cola), 1) if en_orden else len(cola)):
            quedan = (*cola[:i], *cola[i + 1:])
            nuevas = (*colas[:n], quedan, *colas[n + 1:])
            p, contesta = recibir(procesos[yo], de, cola[i])
            if contesta:
                nuevas = enviar(list(zip(pares, nuevas)), yo, contesta, de)
            yield con(yo, p, nuevas)


def primera(p, yo):
    """Mirar solo la propia cola, sin esperar a saber de los demás."""
    return p.fase == "espera" and min(p.cola)[1] == yo


def recorrer(cuantos, en_orden=True, sin_mirar=False):
    pares = list(permutations(range(cuantos), 2))
    inicial = (nuevo(cuantos),) * cuantos, ((),) * len(pares)
    vistos, faltan = {inicial}, [inicial]
    choques = atascos = finales = 0
    while faltan:
        estado = faltan.pop()
        fases = [p.fase for p in estado[0]]
        choques += fases.count(USA) > 1
        siguientes = list(pasos(estado, pares, en_orden, sin_mirar))
        if not siguientes:
            finales += 1
            atascos += fases != [ACABO] * cuantos
        nuevos = set(siguientes) - vistos
        vistos |= nuevos
        faltan += nuevos
    return len(vistos), choques, atascos


if __name__ == "__main__":
    print("                              estados  dos a la vez  atascados")
    for titulo, cuantos, opciones in (
        ("dos procesos", 2, {}),
        ("tres procesos", 3, {}),
        ("dos, sin esperar a saber", 2, {"sin_mirar": True}),
        ("dos, mensajes en desorden", 2, {"en_orden": False}),
    ):
        vistos, choques, atascos = recorrer(cuantos, **opciones)
        print(f"{titulo:27} {vistos:9} {choques:13} {atascos:10}")
