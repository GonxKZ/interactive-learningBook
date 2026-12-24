"""Varios hilos traen cada uno una propuesta y tienen que quedarse todos
con la misma. Prueba todos los órdenes de los pasos y mira si alguna vez
se quedan con propuestas distintas."""


def propone(yo, s, m):
    m["propuesta"][yo] = f"la de {yo}"


# region: protocolos
def mira(yo, s, m):
    # Se queda con la del más pequeño que vea.
    s["elige"] = min(p for p in m["propuesta"] if p)


def cambia(yo, s, m):
    # Un exchange: pone su número y se lleva el que había.
    s["antes"], m["paso"] = m["paso"], yo


def suma(yo, s, m):
    # Un fetch_add: cuenta uno más y se lleva los que había.
    s["antes"], m["van"] = m["van"], m["van"] + 1


def intenta(yo, s, m):
    # Un CAS: pone su número si no hay ninguno, y se lleva el que haya.
    if m["gana"] is None:
        m["gana"] = yo
    s["gana"] = m["gana"]


def tras_cambiar(yo, s, m):
    primero = yo if s["antes"] is None else s["antes"]
    s["elige"] = m["propuesta"][primero]


def tras_sumar(yo, s, m):
    # Si no ha sido el primero, lo fue otro que ya había propuesto.
    otros = [p for p in m["propuesta"] if p and p != m["propuesta"][yo]]
    s["elige"] = m["propuesta"][yo] if s["antes"] == 0 else otros[0]


def tras_intentar(yo, s, m):
    s["elige"] = m["propuesta"][s["gana"]]
# endregion


PROTOCOLOS = {
    "leer y escribir": [propone, mira],
    "exchange": [propone, cambia, tras_cambiar],
    "fetch_add": [propone, suma, tras_sumar],
    "CAS": [propone, intenta, tras_intentar],
}


# region: ordenes
def ordenes(quedan):
    """Todas las maneras de mezclar los pasos de cada hilo."""
    if not any(quedan):
        yield ()
    for yo, n in enumerate(quedan):
        if n:
            menos = quedan[:yo] + (n - 1,) + quedan[yo + 1:]
            for resto in ordenes(menos):
                yield (yo,) + resto


def ejecuta(pasos, hilos, orden):
    m = {"propuesta": [None] * hilos, "paso": None, "van": 0, "gana": None}
    suyos, van = [{} for _ in range(hilos)], [0] * hilos
    for yo in orden:
        pasos[van[yo]](yo, suyos[yo], m)
        van[yo] += 1
    return [s["elige"] for s in suyos]
# endregion


print(f"{'':16}{'hilos':>6}{'órdenes':>9}{'no acuerdan':>13}  por ejemplo")
for nombre, pasos in PROTOCOLOS.items():
    for hilos in (2, 3):
        total, mal, ejemplo = 0, 0, ""
        for orden in ordenes((len(pasos),) * hilos):
            total += 1
            eligen = ejecuta(pasos, hilos, orden)
            if len(set(eligen)) > 1:
                mal += 1
                ejemplo = ejemplo or ", ".join(eligen)
        print(f"{nombre:16}{hilos:>6}{total:>9}{mal:>13}  {ejemplo}"
              .rstrip())
