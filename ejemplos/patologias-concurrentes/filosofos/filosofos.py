"""Filósofos alrededor de una mesa, con un palillo entre cada dos. Pasa
por todas las situaciones a las que se puede llegar y mira tres cosas:
si se pueden quedar todos parados, si alguno se puede quedar sin comer
mientras otros comen, y si pueden moverse sin que coma nadie."""
import sys
from collections import deque

N = int(sys.argv[1]) if len(sys.argv) > 1 else 5


# region: planes
def izquierda(i):
    return i, (i + 1) % N


def uno_al_reves(i):
    return izquierda(i) if i < N - 1 else izquierda(i)[::-1]


def numerados(i):
    return tuple(sorted(izquierda(i)))
# endregion


# region: pasos
def pasos(situacion, orden, sillas, suelta, por_turno):
    """Lo que puede hacer cada uno: (quién, qué, situación nueva)."""
    van, colas = situacion
    for i, lleva in enumerate(van):
        def queda(paso, *cambios):
            nuevas = dict(cambios)
            return (van[:i] + (paso,) + van[i + 1:],
                    tuple(nuevas.get(p, c) for p, c in enumerate(colas)))

        if lleva == "piensa":
            sentados = sum(v != "piensa" for v in van)
            if sentados < sillas:
                yield i, "se sienta", queda(0)
        elif lleva == 2:
            suelto = [(p, colas[p][1:]) for p in orden(i)]
            yield i, "come", queda("piensa", *suelto)
        else:
            palillo = orden(i)[lleva]
            cola = colas[palillo]
            if cola[:1] == (i,) and por_turno or not cola:
                yield i, "coge", queda(lleva + 1, (palillo, cola or (i,)))
            elif por_turno and i not in cola:
                yield i, "pide", queda(lleva, (palillo, cola + (i,)))
            elif suelta and lleva == 1:
                otro = orden(i)[0]
                yield i, "suelta", queda(0, (otro, colas[otro][1:]))
# endregion


def explora(siguientes):
    """Todas las situaciones, y por qué paso se llegó antes a cada una."""
    principio = (("piensa",) * N, ((),) * N)
    mapa, viene, por_ver = {}, {principio: None}, deque([principio])
    while por_ver:
        aqui = por_ver.popleft()
        mapa[aqui] = list(siguientes(aqui))
        for quien, que, sigue in mapa[aqui]:
            if sigue not in viene:
                viene[sigue] = aqui, quien, que
                por_ver.append(sigue)
    return mapa, viene


def componentes(mapa, vale):
    """Los grupos de situaciones de las que se puede ir y volver, sin
    dar los pasos que no valen. (Tarjan, sin recursión.)"""
    orden, bajo, pila, dentro, cuenta = {}, {}, [], set(), 0
    for raiz in mapa:
        if raiz in orden:
            continue
        orden[raiz] = bajo[raiz] = cuenta
        cuenta += 1
        pila.append(raiz)
        dentro.add(raiz)
        camino = [(raiz, iter(mapa[raiz]))]
        while camino:
            aqui, quedan = camino[-1]
            for quien, que, sigue in quedan:
                if not vale(quien, que):
                    continue
                if sigue not in orden:
                    orden[sigue] = bajo[sigue] = cuenta
                    cuenta += 1
                    pila.append(sigue)
                    dentro.add(sigue)
                    camino.append((sigue, iter(mapa[sigue])))
                    break
                if sigue in dentro:
                    bajo[aqui] = min(bajo[aqui], orden[sigue])
            else:
                camino.pop()
                if camino:
                    padre = camino[-1][0]
                    bajo[padre] = min(bajo[padre], bajo[aqui])
                if bajo[aqui] == orden[aqui]:
                    grupo = set()
                    while not grupo or s != aqui:
                        s = pila.pop()
                        dentro.discard(s)
                        grupo.add(s)
                    yield grupo


# region: vueltas
def hay_vuelta(mapa, vale, hace_falta):
    """Si se puede dar vueltas para siempre sin los pasos que no valen,
    y sin que a nadie que pueda seguir se le deje siempre esperando."""
    for grupo in componentes(mapa, vale):
        dados = {(quien, que) for s in grupo for quien, que, otra in mapa[s]
                 if vale(quien, que) and otra in grupo}
        se_mueven = {quien for quien, _ in dados}
        parados = set(range(N)) - se_mueven
        justo = all(any(quien not in {q for q, _, _ in mapa[s]}
                        for s in grupo) for quien in parados)
        if dados and justo and hace_falta(grupo, dados):
            return True
    return False
# endregion


# region: preguntas
def informe(nombre, orden, sillas=N, suelta=False, por_turno=False):
    mapa, _ = explora(
        lambda s: pasos(s, orden, sillas, suelta, por_turno))
    parados = any(not salen for salen in mapa.values())
    sin_comer = any(
        hay_vuelta(mapa, lambda quien, que: (quien, que) != (i, "come"),
                   lambda grupo, dados: any(q == "come" for _, q in dados)
                   and all(v[i] != "piensa" for v, _ in grupo))
        for i in range(N))
    nadie = hay_vuelta(mapa, lambda quien, que: que != "come",
                       lambda grupo, dados: True)
    dice = ["sí" if algo else "no" for algo in (parados, sin_comer, nadie)]
    print(f"{nombre:22}{len(mapa):>12}"
          + "".join(f"{uno:>12}" for uno in dice))
# endregion


def historia(orden):
    """La manera más corta de quedarse todos parados."""
    mapa, viene = explora(
        lambda s: pasos(s, orden, N, suelta=False, por_turno=False))
    aqui = next(s for s, salen in mapa.items() if not salen)
    dichos = []
    while viene[aqui] is not None:
        aqui, quien, que = viene[aqui]
        dichos.append(f"{quien} {que}")
    print(", ".join(reversed(dichos)))


if __name__ == "__main__":
    if sys.argv[2:] == ["historia"]:
        sys.exit(historia(izquierda))
    print(f"{f'{N} filósofos':22}{'situaciones':>12}{'se paran':>12}"
          f"{'uno ayuna':>12}{'nadie come':>12}")
    informe("primero el izquierdo", izquierda)
    informe("uno, al revés", uno_al_reves)
    informe("palillos numerados", numerados)
    informe("una silla menos", izquierda, sillas=N - 1)
    informe("o lo suelta", izquierda, suelta=True)
    informe("numerados y por turno", numerados, por_turno=True)
