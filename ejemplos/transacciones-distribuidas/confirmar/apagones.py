"""Madrid coordina una transferencia, y se apaga en un momento al azar."""
import random
import sys

import dosfases
import paxos_commit as pc
from red import Red, viaje

SITIOS = ["Madrid", "Bogotá", "Fráncfort"]


# region: historias
def dos_fases(apagon=None):
    red = Red()
    todos = [dosfases.Participante(red, s) for s in SITIOS]
    dosfases.Coordinador(red, "Madrid", todos).empieza()
    if apagon is not None:
        red.apagadas["Madrid"] = apagon
    red.corre()
    return red, todos


def paxos(apagon=None):
    red = Red()
    todos = [pc.Participante(red, s, 2) for s in SITIOS]
    aceptan = [pc.Aceptador(red, s, 3) for s in SITIOS]
    primero = pc.Lider(red, "Madrid", todos, aceptan)
    cerca = [aceptan[0], aceptan[2]]         # Madrid y Fráncfort
    for p in todos:
        red.manda("Madrid", p.sitio, p.prepara, cerca, [primero])
    if apagon is not None:
        red.apagadas["Madrid"] = apagon
        otro = pc.Lider(red, "Fráncfort", todos, aceptan)
        red.luego(500, "Fráncfort", otro.releva, 1)
    red.corre()
    return red, todos
# endregion


def sin_apagones():
    print("viajes: Madrid y Bogotá, %.0f ms; Madrid y Fráncfort, %.0f;"
          " Bogotá y Fráncfort, %.0f" % (viaje("Madrid", "Bogotá"),
          viaje("Madrid", "Fráncfort"), viaje("Bogotá", "Fráncfort")))
    print("\nse sabe en          ", *(f"{s:>10}" for s in SITIOS))
    for nombre, protocolo in ("dos fases", dos_fases), ("Paxos Commit",
                                                        paxos):
        _, todos = protocolo()
        print(f"{nombre:20}", *(f"{p.supo:7.0f} ms" for p in todos))


# region: apagones
def tras_el_apagon(protocolo, instante, preguntan):
    """Qué acaban sabiendo Bogotá y Fráncfort. Nada, si es None."""
    _, (madrid, *vivos) = protocolo(instante)
    estados = {p.estado for p in vivos}
    if preguntan and "preparada" in estados:
        estados = {dosfases.se_preguntan(vivos)}
    if "preparada" in estados or None in estados:
        return None
    (final,) = estados                   # si no coinciden, revienta aquí
    assert madrid.supo is None or madrid.estado == final
    return final
# endregion


def con_apagones(casos, veces=20_000):
    print("de cada mil apagones     confirmada   abortada   sin saber")
    for nombre, protocolo, preguntan in casos:
        dura = max(p.supo for p in protocolo()[1])
        azar = random.Random(5)
        cuenta = {"confirmada": 0, "abortada": 0, None: 0}
        for _ in range(veces):
            cuenta[tras_el_apagon(protocolo, azar.uniform(0, dura),
                                  preguntan)] += 1
        print(f"{nombre:24}", *(f"{1000 * c / veces:10.0f}"
                                for c in cuenta.values()))


if sys.argv[1] == "sin":
    sin_apagones()
elif sys.argv[1] == "dos":
    con_apagones([("esperan a Madrid", dos_fases, False),
                  ("se preguntan entre ellos", dos_fases, True)])
else:
    con_apagones([("Paxos Commit", paxos, False)])
