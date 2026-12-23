"""La máquina de x86-TSO, con todas sus maneras de avanzar. Cada hilo
tiene un búfer de escrituras, y la memoria es de todos."""
import sys

from prueba import acaban, lee_archivo


# region: reglas
def lo_que_puede_pasar(hilos, estado):
    hechos, bufers, memoria, registros = estado
    for h, hilo in enumerate(hilos):
        bufer = bufers[h]
        if bufer:  # sale la escritura más antigua
            (donde, valor), *quedan = bufer
            yield (hechos, con(bufers, h, tuple(quedan)),
                   apunta(memoria, donde, valor), registros)
        if hechos[h] == len(hilo):
            continue
        paso, sigue = hilo[hechos[h]], con(hechos, h, hechos[h] + 1)
        if paso.que == "lee":  # lo más reciente de su búfer, o la memoria
            valor = dict(memoria).get(paso.donde, 0)
            valor = dict(bufer).get(paso.donde, valor)
            yield (sigue, bufers, memoria,
                   apunta(registros, paso.registro, valor))
        elif paso.que == "valla":  # espera a que el búfer esté vacío
            if not bufer:
                yield sigue, bufers, memoria, registros
        elif paso.como == "xchg":  # espera, y va derecha a la memoria
            if not bufer:
                yield (sigue, bufers,
                       apunta(memoria, paso.donde, paso.valor), registros)
        else:
            escrita = (paso.donde, paso.valor)
            yield (sigue, con(bufers, h, (*bufer, escrita)), memoria,
                   registros)
# endregion


def con(tupla, cual, valor):
    return tupla[:cual] + (valor,) + tupla[cual + 1:]


def apunta(pares, donde, valor):
    return tuple(sorted((dict(pares) | {donde: valor}).items()))


def explora(hilos):
    """Todos los finales, y por cuántas situaciones se puede pasar."""
    principio = ((0,) * len(hilos), ((),) * len(hilos), (), ())
    vistos, por_ver, finales = {principio}, [principio], set()
    while por_ver:
        estado = por_ver.pop()
        siguen = list(lo_que_puede_pasar(hilos, estado))
        if not siguen:
            _, _, memoria, registros = estado
            finales.add(frozenset(f"{r}={v}" for r, v in registros)
                        | acaban(hilos, dict(memoria)))
        por_ver += set(siguen) - vistos
        vistos.update(siguen)
    return finales, len(vistos)


if __name__ == "__main__":
    print(f"{'':16}{'se busca':22}{'¿sale?':8}finales  situaciones")
    for nombre, hilos, busca in lee_archivo(sys.argv[1]):
        finales, situaciones = explora(hilos)
        sale = "sí" if busca in finales else "no"
        print(f"{nombre:16}{' '.join(sorted(busca)):22}{sale:8}"
              f"{len(finales):7}{situaciones:13}")
