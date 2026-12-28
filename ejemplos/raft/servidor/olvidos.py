"""Tres servidores que se apagan y vuelven. Se prueba todo lo que puede
pasar, olvidando cada vez una de las cosas que tenían en el disco."""

import sys
from collections import deque

from servidor import Entrada, Servidor

NOMBRES = "ABC"
MANDATOS, POSICIONES = 3, 1


def servidor(i, foto):
    """Un servidor de verdad, a partir de lo que se ha guardado de él."""
    uno = Servidor(NOMBRES[i])
    (uno.mandato, uno.voto, uno.papel, registro, uno.confirmado,
     votos) = foto
    uno.registro = list(registro)
    return uno, votos


def foto(uno, votos=frozenset()):
    if uno.papel == "seguidor":
        votos = frozenset()
    return (uno.mandato, uno.voto, uno.papel, tuple(uno.registro),
            uno.confirmado, votos)


# region: vuelve
def vuelve(i, suya, olvida):
    """Se apaga y arranca. Los votos y lo confirmado se pierden siempre."""
    antes, _ = servidor(i, suya)
    uno = Servidor(NOMBRES[i])
    if olvida != "mandato":
        uno.mandato = antes.mandato
    if olvida != "voto":
        uno.voto = antes.voto
    if olvida != "registro":
        uno.registro = antes.registro
    return foto(uno)
# endregion


def pasos(estado, olvida):
    for i, suya in enumerate(estado):
        uno, votos = servidor(i, suya)
        if uno.papel != "líder" and uno.mandato < MANDATOS:
            uno.se_entera(uno.mandato + 1)
            uno.voto, uno.papel = uno.nombre, "candidato"
            yield (f"{uno.nombre} se presenta al {uno.mandato}",
                   cambia(estado, i, foto(uno, frozenset({i}))))
        if suya != vuelve(i, suya, olvida):
            yield (f"{NOMBRES[i]} se apaga y vuelve",
                   cambia(estado, i, vuelve(i, suya, olvida)))
        uno, votos = servidor(i, suya)
        if uno.papel == "líder" and len(uno.registro) < POSICIONES:
            orden = f"{uno.nombre}{uno.mandato}"
            uno.registro.append(Entrada(uno.mandato, orden))
            yield (f"{uno.nombre} apunta «{orden}» en la "
                   f"{len(uno.registro)}", cambia(estado, i, foto(uno)))
        for j, del_otro in enumerate(estado):
            if j != i and suya[2] != "seguidor":
                yield habla(estado, i, j)


def habla(estado, i, j):
    """Una petición con su respuesta, según el papel de quien habla."""
    (uno, votos), (otro, suyos) = (servidor(n, estado[n]) for n in (i, j))
    if uno.papel == "candidato":
        mandato, bien = otro.pide_el_voto(uno.mandato, uno.nombre,
                                          uno.ultima())
        if bien:
            votos |= {j}
        que = f"{uno.nombre} le pide el voto a {otro.nombre}"
        if len(votos) == 2:
            uno.papel, votos = "líder", frozenset()
            que += f" y manda en el {uno.mandato}"
    else:
        mandato, bien = otro.anade(uno.mandato, (0, 0), uno.registro,
                                   uno.confirmado)
        que = f"{uno.nombre} le copia su registro a {otro.nombre}"
        ultimo, donde = uno.ultima()
        if bien and ultimo == uno.mandato:
            uno.confirmado = donde
    uno.se_entera(mandato)
    estado = cambia(estado, j, foto(otro, suyos))
    return que, cambia(estado, i, foto(uno, votos))


def cambia(estado, i, suya):
    return estado[:i] + (suya,) + estado[i + 1:]


# region: mal
def mal(estado, mandan, aplicadas):
    """Lo que no puede pasar. Mira también lo que ya había pasado."""
    for i, foto in enumerate(estado):
        mandato, _, papel, registro, confirmado, _ = foto
        if papel == "líder" and mandan.setdefault(mandato, i) != i:
            return f"dos líderes en el mandato {mandato}"
        for donde in range(confirmado):
            orden = registro[donde].orden
            if aplicadas.setdefault(donde, orden) != orden:
                return f"dos órdenes aplicadas en la {donde + 1}"
# endregion


def busca(olvida):
    nuevo = foto(Servidor("A"))
    inicio = (nuevo,) * 3, (), ()
    viene_de, cola = {inicio: None}, deque([inicio])
    while cola:
        punto = cola.popleft()
        estado, mandan, aplicadas = punto
        for que, otro in pasos(estado, olvida):
            m, a = dict(mandan), dict(aplicadas)
            falla = mal(otro, m, a)
            sigue = (otro, tuple(sorted(m.items())),
                     tuple(sorted(a.items())))
            if falla:
                historia = camino(punto, viene_de) + [que]
                return len(viene_de), historia, falla
            if sigue not in viene_de:
                viene_de[sigue] = que, punto
                cola.append(sigue)
    return len(viene_de), None, None


def camino(punto, viene_de):
    historia = []
    while viene_de[punto]:
        que, punto = viene_de[punto]
        historia.append(que)
    return historia[::-1]


if len(sys.argv) > 1:
    _, historia, falla = busca(sys.argv[1])
    print(f"al volver olvida el {sys.argv[1]}")
    for n, que in enumerate(historia, 1):
        print(f"{n:3}  {que}")
    print("    ", falla)
else:
    print("al volver olvida       estados")
    for olvida in "nada", "voto", "mandato", "registro":
        vistos, historia, falla = busca(olvida)
        acaba = f"en {len(historia)} pasos, {falla}" if falla else "nunca"
        print(f"{olvida:16}{vistos:14}   {acaba}")
