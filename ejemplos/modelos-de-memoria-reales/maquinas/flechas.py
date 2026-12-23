"""Las mismas pruebas, sin máquina. Un final vale si se puede explicar
sin que las flechas de quién va antes den la vuelta."""
import itertools
import sys

from prueba import Paso, acaban, lee_archivo


# region: ata
def en_una_fila(a, b, en_medio):
    return True


def x86(a, b, en_medio):
    return (not (a.que == "escribe" and b.que == "lee")
            or "xchg" in (a.como, b.como)
            or any(p.que == "valla" for p in en_medio))
# endregion


# region: ata-arm
def arm(a, b, en_medio):
    vallas = {p.que for p in en_medio}
    dependen = [p for p in (*en_medio, b)
                if a.registro and p.direccion == a.registro]
    return ("valla" in vallas
            or "dmb ishld" in vallas and a.que == "lee"
            or "dmb ishst" in vallas and a.que == b.que == "escribe"
            or a.como in ("ldar", "ldapr") or b.como == "stlr"
            or a.como == "stlr" and b.como == "ldar"
            or b in dependen or bool(dependen) and b.que == "escribe"
            or a.registro and b.condicion == a.registro
            and b.que == "escribe")
# endregion


def dan_la_vuelta(flechas):
    """Se quitan los que no tienen a nadie detrás hasta que no hay más."""
    while flechas:
        salen = {a for a, _ in flechas}
        quedan = [(a, b) for a, b in flechas if b in salen]
        if len(quedan) == len(flechas):
            return True
        flechas = quedan
    return False


def finales(hilos, ata):
    accesos = [p for hilo in hilos for p in hilo if p.donde]
    lecturas = [p for p in accesos if p.que == "lee"]
    sitios = sorted({p.donde for p in accesos})
    ceros = {d: Paso(-1, 0, "escribe", d) for d in sitios}
    escriben = {d: [p for p in accesos if p.donde == d
                    and p.que == "escribe"] for d in sitios}
    seguidos = [(a, b) for hilo in hilos
                for a, b in itertools.combinations(hilo, 2)
                if a.donde and b.donde]
    atados = [(a, b) for a, b in seguidos
              if ata(a, b, hilos[a.hilo][a.puesto + 1:b.puesto])]
    del_mismo = [(a, b) for a, b in seguidos if a.donde == b.donde]
    salen = set()
    # region: comprueba
    # De qué escritura lee cada lectura, y en qué orden queda cada sitio.
    for de in itertools.product(*([ceros[l.donde], *escriben[l.donde]]
                                  for l in lecturas)):
        for orden in itertools.product(*map(itertools.permutations,
                                            escriben.values())):
            fila = {d: [ceros[d], *o] for d, o in zip(sitios, orden)}
            flechas = [par for d in sitios
                       for par in itertools.combinations(fila[d], 2)]
            for lectura, escrita in zip(lecturas, de):
                donde = fila[lectura.donde]
                flechas.append((escrita, lectura))
                flechas += [(lectura, otra)
                            for otra in donde[donde.index(escrita) + 1:]]
            entre_hilos = [(a, b) for a, b in flechas if a.hilo != b.hilo]
            if (not dan_la_vuelta(del_mismo + flechas)
                    and not dan_la_vuelta(atados + entre_hilos)):
                salen.add(frozenset(
                    f"{l.registro}={e.valor}" for l, e in zip(lecturas, de))
                    | acaban(hilos, {d: f[-1].valor
                                     for d, f in fila.items()}))
    # endregion
    return salen


if __name__ == "__main__":
    ruta, *cuales = sys.argv[1:]
    maquinas = [("en una fila", en_una_fila), ("x86", x86), ("Arm", arm)]
    maquinas = [m for m in maquinas if not cuales or m[0] in cuales]
    print(f"{'':24}{'se busca':22}"
          + "".join(f"{nombre:>12}" for nombre, _ in maquinas))
    for nombre, hilos, busca in lee_archivo(ruta):
        print(f"{nombre:24}{' '.join(sorted(busca)):22}" + "".join(
            f"{'sí' if busca in finales(hilos, ata) else 'no':>12}"
            for _, ata in maquinas))
