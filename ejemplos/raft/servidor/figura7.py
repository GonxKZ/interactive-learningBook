"""Seis registros que no coinciden con el del líder, y cómo se arreglan.
Es la figura 7 del artículo, con la entrada vacía del mandato nuevo."""

import sys
from os.path import commonprefix

from servidor import Entrada, Servidor

LIDER = "11144556668"      # el 8 es lo primero que hace al ganar
OTROS = {"a": "111445566", "b": "1114", "c": "11144556666",
         "d": "111445566677", "e": "1114444", "f": "11122233333"}
MANDATO = 8


def registro(mandatos):
    """El mismo mandato y la misma posición son la misma orden."""
    return [Entrada(int(m), f"{m}-{n}") for n, m in enumerate(mandatos, 1)]


def servidor(nombre, mandatos):
    return Servidor(nombre, registro(mandatos), int(max(mandatos)))


# region: reparar
def repara(lider, otro, salta):
    """Retrocede hasta la última entrada en que coinciden, y desde ahí
    manda todo lo suyo. Devuelve cuántas veces le han dicho que no."""
    siguiente, noes = len(lider.registro), 0    # empieza por lo último
    while True:
        donde = siguiente - 1
        previa = lider.registro[donde - 1].mandato if donde else 0, donde
        _, bien = otro.anade(MANDATO, previa, lider.registro[donde:], 0)
        if bien:
            return noes
        noes += 1
        siguiente = (atras(lider, otro, siguiente) if salta
                     else siguiente - 1)


def atras(lider, otro, siguiente):
    """El otro dice qué mandato tiene ahí y dónde empieza. El líder se
    salta el mandato entero."""
    if len(otro.registro) < siguiente - 1:
        return len(otro.registro) + 1
    suyo = otro.registro[siguiente - 2].mandato
    del_lider = [n for n, e in enumerate(lider.registro, 1)
                 if e.mandato == suyo]
    if del_lider and del_lider[-1] < siguiente - 1:
        return del_lider[-1] + 1
    return next(n for n, e in enumerate(otro.registro, 1)
                if e.mandato == suyo)
# endregion


def dibuja(entradas):
    return "".join(str(e.mandato) for e in entradas)


# region: votos
def le_votan(candidato, todos):
    """Quiénes tienen un registro que no va por delante del suyo."""
    return [otro.nombre for otro in todos
            if candidato.ultima() >= otro.ultima()]
# endregion


if sys.argv[1:] == ["votos"]:
    vivos = [servidor(nombre, suyo) for nombre, suyo in OTROS.items()]
    print("sin el líder quedan seis de siete, y hacen falta cuatro votos")
    for uno in vivos:
        votos = le_votan(uno, vivos)
        print(f"  {uno.nombre}  {dibuja(uno.registro):13}"
              f"{'gana   ' if len(votos) >= 4 else 'no gana'}"
              f"  le votan {' '.join(votos)}")
else:
    print(f"líder  {LIDER}")
    print(f"{'':24}de una en una   saltando   borra   queda")
    for nombre, suyo in OTROS.items():
        noes = []
        for salta in False, True:
            lider, otro = servidor("líder", LIDER), servidor(nombre, suyo)
            noes.append(repara(lider, otro, salta))
        comun = len(commonprefix([suyo, LIDER]))
        queda = "igual" if otro.registro == lider.registro else "distinto"
        print(f"  {nombre}    {suyo:13}{noes[0]:12}{noes[1]:14}"
              f"{len(suyo) - comun:8}   {queda}")
