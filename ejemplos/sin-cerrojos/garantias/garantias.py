"""Cuatro maneras de sumar uno a un contador entre varios hilos. Pasa por
todas las situaciones a las que se puede llegar y contesta tres cosas:
si uno solo acaba siempre, si siempre acaba alguno y si acaban todos."""
import sys

N = int(sys.argv[1]) if len(sys.argv) > 1 else 3


# region: maneras
# Cada función da un paso del hilo que se llama `yo`. `m` es la memoria que
# comparten, `s` es lo suyo y `s["en"]` es el paso por el que va. Devuelve
# si con ese paso ha terminado la suma.

def con_cerrojo(yo, s, m):
    if s["en"] == 0:
        if m["cerrojo"] is None:
            m["cerrojo"], s["en"] = yo, 1
    elif s["en"] == 1:
        m["n"], s["en"] = m["n"] + 1, 2
    else:
        m["cerrojo"], s["en"] = None, 0
        return True


def dos_pasos(yo, s, m):
    if s["en"] == 0:
        m["turno"], s["en"] = yo, 1
    elif s["en"] == 1:
        s["visto"], s["en"] = m["n"], 2
    else:
        s["en"] = 0
        if m["turno"] == yo:
            m["n"], m["turno"] = s.pop("visto") + 1, None
            return True
        s.pop("visto")


def con_cas(yo, s, m):
    if s["en"] == 0:
        s["visto"], s["en"] = m["n"], 1
    else:
        s["en"] = 0
        if m["n"] == s.pop("visto"):
            m["n"] += 1
            return True


def de_una_vez(yo, s, m):
    m["n"] += 1
    return True
# endregion


def foto(suyos, m):
    """La situación. Del contador solo importa si lo que apuntó cada uno
    sigue siendo lo que hay, porque un valor viejo no vuelve."""
    al_dia = tuple((s["en"], s.get("visto") == m["n"]) for s in suyos)
    return al_dia, m["cerrojo"], m["turno"]


def explora(manera):
    """Desde cada situación, a cuál lleva cada hilo y si ha acabado."""
    suyos = [{"en": 0} for _ in range(N)]
    memoria = {"n": 0, "cerrojo": None, "turno": None}
    mapa, por_ver = {}, [(suyos, memoria)]
    while por_ver:
        suyos, memoria = por_ver.pop()
        aqui = foto(suyos, memoria)
        if aqui in mapa:
            continue
        mapa[aqui] = []
        for yo in range(N):
            s, m = [dict(x) for x in suyos], dict(memoria)
            acaba = bool(manera(yo, s[yo], m))
            mapa[aqui].append((yo, foto(s, m), acaba))
            por_ver.append((s, m))
    return mapa


# region: vueltas
def da_vueltas(mapa, vale, hace_falta=lambda yo: True):
    """Si dando solo los pasos que valen se puede volver a la misma
    situación, y en la vuelta hay alguno de los que hacen falta."""
    def llega(desde):
        vistas, por_ver = set(), [desde]
        while por_ver:
            for yo, sigue, acaba in mapa[por_ver.pop()]:
                if vale(yo, acaba) and sigue not in vistas:
                    vistas.add(sigue)
                    por_ver.append(sigue)
        return vistas

    return any(vale(yo, acaba) and hace_falta(yo)
               and (aqui == sigue or aqui in llega(sigue))
               for aqui, pasos in mapa.items()
               for yo, sigue, acaba in pasos)


def preguntas(mapa):
    solo = any(da_vueltas(mapa, lambda yo, acaba: yo == h and not acaba)
               for h in range(N))
    nadie = da_vueltas(mapa, lambda yo, acaba: not acaba)
    alguno = any(da_vueltas(mapa,
                            lambda yo, acaba: yo != h or not acaba,
                            lambda yo: yo == h)
                 for h in range(N))
    return [not solo, not nadie, not alguno]
# endregion


if __name__ == "__main__":
    print(f"{f'{N} hilos':14}{'situaciones':>12}{'uno solo':>12}"
          f"{'alguno':>12}{'todos':>12}")
    for nombre, manera in (("con cerrojo", con_cerrojo),
                           ("dos pasos", dos_pasos),
                           ("con CAS", con_cas),
                           ("de una vez", de_una_vez)):
        mapa = explora(manera)
        dice = ["sí" if bien else "no" for bien in preguntas(mapa)]
        print(f"{nombre:14}{len(mapa):>12}"
              + "".join(f"{uno:>12}" for uno in dice))
