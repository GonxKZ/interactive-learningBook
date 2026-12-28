"""Una memoria en la que cada escritura llega a cada hilo por su cuenta,
como en Power. Los hilos van en orden, y ninguna variable se escribe dos
veces."""
import sys

from prueba import lee_archivo


# region: reglas
def lo_que_puede_pasar(hilos, estado, a_la_vez):
    hechos, llegadas, vallas, registros = estado
    todos = frozenset(range(len(hilos)))
    ha_llegado = {w: dict(llegadas).get(w, frozenset())
                  for w, _ in llegadas}
    for escrita, tiene in llegadas:  # llega a uno más, o a los demás
        for h in todos - tiene:
            antes = dict(vallas).get(escrita, frozenset())
            nuevos = todos if a_la_vez else tiene | {h}
            if all(nuevos <= ha_llegado[w] for w in antes):
                yield (hechos, pon(llegadas, escrita, nuevos), vallas,
                       registros)
    for h, hilo in enumerate(hilos):
        if hechos[h] == len(hilo):
            continue
        paso = hilo[hechos[h]]
        sigue = hechos[:h] + (hechos[h] + 1,) + hechos[h + 1:]
        vistas = {w for w, tiene in llegadas if h in tiene}
        if paso.que == "lee":
            valor = max([v for d, v in vistas if d == paso.donde] + [0])
            yield (sigue, llegadas, vallas,
                   pon(registros, paso.registro, valor))
        elif paso.que == "sync":  # lo que ha visto lo tienen que ver todos
            if all(ha_llegado[w] == todos for w in vistas):
                yield sigue, llegadas, vallas, registros
        elif paso.que == "lwsync":  # lo que venga irá detrás de lo visto
            yield (sigue, llegadas, pon(vallas, h, frozenset(vistas)),
                   registros)
        else:
            escrita = (paso.donde, paso.valor)
            yield (sigue, pon(llegadas, escrita, frozenset({h})),
                   pon(vallas, escrita, dict(vallas).get(h, frozenset())),
                   registros)
# endregion


def pon(pares, donde, valor):
    return tuple(sorted((dict(pares) | {donde: valor}).items(), key=repr))


def finales(hilos, a_la_vez):
    principio = ((0,) * len(hilos), (), (), ())
    vistos, por_ver, salen = {principio}, [principio], set()
    while por_ver:
        estado = por_ver.pop()
        siguen = set(lo_que_puede_pasar(hilos, estado, a_la_vez))
        if not siguen:
            salen.add(frozenset(f"{r}={v}" for r, v in estado[3]))
        por_ver += siguen - vistos
        vistos |= siguen
    return salen


if __name__ == "__main__":
    print(f"{'':20}{'se busca':22}{'uno a uno':>10}{'a la vez':>10}")
    for nombre, hilos, busca in lee_archivo(sys.argv[1]):
        print(f"{nombre:20}{' '.join(sorted(busca)):22}" + "".join(
            f"{'sí' if busca in finales(hilos, junto) else 'no':>10}"
            for junto in (False, True)))
