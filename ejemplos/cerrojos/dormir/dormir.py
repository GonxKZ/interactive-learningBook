"""Recorre todo lo que puede pasar con tres hilos y un cerrojo que duerme.

El entero del cerrojo tiene tres bits, para que se vea qué pasa al
acabarse. Con «solos» detrás del archivo, un dormido puede volver sin
que lo llamen, como permite futex.
"""
import re
import sys
from collections import deque

FUERA, DORMIDO = 0, -1
VUELTA = 8  # con tres bits se cuenta del 0 al 7


def traducir(texto):
    pasos, etiquetas = ["fuera"], {"fin": FUERA}
    for linea in texto.splitlines():
        *etiqueta, orden = linea.split(": ")
        etiquetas.update(dict.fromkeys(etiqueta, len(pasos)))
        pasos.append(orden)
    return pasos, etiquetas


def cuenta(pregunta, val, c):
    """Se compara con tres bits, como haría un entero de ese tamaño."""
    uno, signo, otro = re.split(" (==|!=) ", pregunta)
    uno, otro = (eval(lado, {"val": val, "c": c}) % VUELTA
                 for lado in (uno, otro))
    return (uno == otro) == (signo == "==")


def corre(linea, c):
    """Lo que solo mira c no lo ve nadie, así que no es un paso aparte."""
    while True:
        orden = pasos[linea] if linea < len(pasos) else "ve a fin"
        if orden.startswith("si "):
            pregunta, destino = orden[3:].split(" ve a ")
            linea = (etiquetas[destino] if cuenta(pregunta, 0, c)
                     else linea + 1)
        elif orden.startswith("ve a "):
            linea = etiquetas[orden[5:]]
        else:
            return linea


# region: un-paso
def un_paso(estado, yo):
    """Lo que puede hacer un hilo ahora: qué cuenta y cómo queda todo."""
    val, lineas, cs, dormidos = estado
    if yo in dormidos:
        if solos:
            yield "vuelve sin que lo llamen", (
                val, lineas, cs, dormidos - {yo})
        return
    orden, c = pasos[lineas[yo]], cs[yo]
    dice, nuevo, duermen = orden, val, [dormidos]
    if orden.startswith("c = cambia "):  # c = cambia 0 por 1
        _, _, _, si, _, pon = orden.split()
        nuevo, c = (int(pon) if val == int(si) else val), val
        dice += ", y puede" if val == int(si) else f", y no: vale {val}"
    elif orden.startswith("c = pon "):
        nuevo, c = int(orden[-1]), val
        dice += f", y c es {c}"
    elif orden.startswith("c = "):  # c = val++ o c = val--
        nuevo, c = (val + (1 if "++" in orden else -1)) % VUELTA, val
        dice += f", y c es {c}"
    elif orden == "val = 0":
        nuevo = 0
    elif orden.startswith("duerme"):
        _, _, pregunta = orden.partition(" si ")
        if not pregunta or cuenta(pregunta, val, c):
            duermen, dice = [dormidos | {yo}], "se duerme"
        else:
            dice = f"no se duerme, porque val es {val}"
    elif orden == "despierta":
        duermen = [dormidos - {uno} for uno in dormidos] or [dormidos]
        dice += "" if dormidos else ", y no había nadie"
    for quedan in duermen:
        otras, otros = list(lineas), list(cs)
        otros[yo] = c
        otras[yo] = corre(lineas[yo] + 1, c)
        if otras[yo] == FUERA:
            otros[yo] = 0
        yield dice, (nuevo, tuple(otras), tuple(otros), quedan)
# endregion


def recorrer(inicial):
    viene_de, salidas, pendientes = {inicial: None}, {}, deque([inicial])
    while pendientes:
        esta = pendientes.popleft()
        salidas[esta] = [(yo, que, nuevo) for yo in range(3)
                         for que, nuevo in un_paso(esta, yo)]
        for yo, que, nuevo in salidas[esta]:
            if nuevo not in viene_de:
                viene_de[nuevo] = (esta, yo, que)
                pendientes.append(nuevo)
    return viene_de, salidas


def camino(viene_de, esta):
    dados = []
    while viene_de[esta]:
        esta, yo, que = viene_de[esta]
        if que != "fuera":
            dados.append(f"  {'ABC'[yo]}  {que}")
    return reversed(dados)


def dentro(estado):
    return [yo for yo in range(3) if pasos[estado[1][yo]] == "DENTRO"]


# region: olvidado
def olvidado(estado):
    """Hay alguien dormido y nadie en marcha que lo vaya a despertar."""
    _, lineas, _, dormidos = estado
    return dormidos and all(yo in dormidos or lineas[yo] == FUERA
                            for yo in range(3))
# endregion


def vueltas(salidas):
    """Llamadas que vuelven sin dormir mientras quien está dentro no se
    mueve."""
    mas = 0
    for esta in salidas:
        if dentro(esta) != [0]:
            continue
        vistos, pendientes = {(esta, 0)}, [(esta, 0)]
        while pendientes:
            estado, van = pendientes.pop()
            mas = max(mas, van)
            for yo, que, nuevo in salidas[estado]:
                otro = (nuevo, van + que.startswith("no se duerme"))
                if yo and dentro(nuevo) == [0] and otro not in vistos:
                    vistos.add(otro)
                    pendientes.append(otro)
    return mas


def solo(estado):
    """Llamadas al núcleo de un hilo que entra y sale sin nadie más."""
    llamadas = 0
    while True:
        (que, estado), = un_paso(estado, 0)
        llamadas += que.startswith(("despierta", "duerme", "no se"))
        if estado[1][0] == FUERA:
            return llamadas


solos = "solos" in sys.argv
pasos, etiquetas = traducir(open(sys.argv[1]).read())
inicial = (0, (FUERA,) * 3, (0,) * 3, frozenset())
viene_de, salidas = recorrer(inicial)
print(f"{sys.argv[1]}: {len(salidas)} situaciones")
for que, malo in (("dos dentro", lambda e: len(dentro(e)) > 1),
                  ("uno dormido para siempre", olvidado)):
    primero = next((e for e in viene_de if malo(e)), None)
    print(f"  {que:40} {'puede pasar' if primero else 'nunca'}")
    if primero:
        print(*camino(viene_de, primero), sep="\n")
        break
sobra = any(que.endswith("nadie") for todos in salidas.values()
            for _, que, _ in todos)
for que, respuesta in (
        ("llamadas al núcleo sin nadie más", solo(inicial)),
        ("llamadas seguidas que no duermen a nadie", vueltas(salidas)),
        ("avisos sin nadie dormido", "puede pasar" if sobra else "nunca")):
    print(f"  {que:40} {respuesta}")
