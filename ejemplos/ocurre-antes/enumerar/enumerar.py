"""Todos los finales de un programa pequeño con hilos, de dos maneras: en
una sola fila y con las reglas de la norma de C++. Dice si hay carrera."""
import itertools
import re
import sys


class Hecho:
    """Un acceso a la memoria. El hilo 0 pone los valores del principio."""
    def __init__(self, hilo, puesto, que, donde, valor, orden):
        self.hilo, self.puesto, self.que = hilo, puesto, que
        self.donde, self.valor, self.orden = donde, valor, orden


def lee(texto):
    """Las variables, y las líneas de cada hilo con su sangría."""
    variables, hilos = {}, []
    for linea in texto.splitlines():
        sangra, linea = len(linea) - len(linea.lstrip()), linea.strip()
        if linea.startswith("hilo"):
            hilos.append([])
        elif hilos and linea:
            hilos[-1].append((sangra, linea))
        elif linea:
            partes = re.match(r"(\w+) = (\d+), (\w+)", linea)
            variables[partes[1]] = (int(partes[2]), partes[3])
    return variables, hilos


def accesos(hilo, lecturas):
    """Lo que hace un hilo si sus lecturas devuelven esos valores."""
    registros, hechos, salta = {}, [], None
    lecturas = iter(lecturas)
    for sangra, linea in hilo:
        if salta is not None and sangra > salta:
            continue
        salta = None
        if pregunta := re.match(r"si (\w+) == (\d+):", linea):
            if registros[pregunta[1]] != int(pregunta[2]):
                salta = sangra
            continue
        partes = re.match(r"(\w+) = (\w+)(?:, (\w+))?", linea)
        a, de, orden = partes.groups()
        if de.isdigit():
            hechos.append(("escribe", a, int(de), orden))
        else:
            registros[a] = next(lecturas, 0)
            hechos.append(("lee", de, registros[a], orden))
    return hechos, registros


# region: ocurre-antes
def cierre(flechas):
    """Si de A se llega a B y de B a C, de A se llega a C."""
    todas = set(flechas)
    while nuevas := {(a, d) for a, b in todas
                     for c, d in todas if b is c} - todas:
        todas |= nuevas
    return todas


def ocurre_antes(hechos, viene_de):
    secuenciado = {(a, b) for a in hechos for b in hechos
                   if a.hilo == b.hilo and a.puesto < b.puesto}
    sincroniza = {(escrita, leida) for leida, escrita in viene_de.items()
                  if escrita.orden in ("release", "seq_cst")
                  and leida.orden in ("acquire", "seq_cst")}
    return cierre(secuenciado | sincroniza)


def carreras(hechos, antes):
    return [(a, b) for a, b in itertools.combinations(hechos, 2)
            if a.donde == b.donde and "escribe" in (a.que, b.que)
            and "normal" in (a.orden, b.orden)
            and (a, b) not in antes and (b, a) not in antes]
# endregion


def todos_los_accesos(variables, hilos):
    """Unos accesos por cada cosa que podrían devolver las lecturas."""
    texto = "\n".join(linea for hilo in hilos for _, linea in hilo)
    valores = {int(v) for v in re.findall(r"= (\d+)", texto)}
    valores |= {valor for valor, _ in variables.values()}
    posibles = []
    for hilo in hilos:
        lee_veces = sum(" = " in l and not l.split(" = ")[1][0].isdigit()
                        for _, l in hilo if not l.startswith("si "))
        distintos = {}
        for dan in itertools.product(sorted(valores), repeat=lee_veces):
            hechos, registros = accesos(hilo, dan)
            distintos[tuple(hechos)] = registros
        posibles.append(distintos.items())
    for eleccion in itertools.product(*posibles):
        hechos = [Hecho(0, i, "escribe", v, variables[v][0], "inicio")
                  for i, v in enumerate(variables)]
        registros = {}
        for numero, (suyos, suyo) in enumerate(eleccion, 1):
            registros |= suyo
            for i, (que, donde, valor, orden) in enumerate(suyos):
                if variables[donde][1] == "normal":
                    orden = "normal"
                hechos.append(Hecho(numero, i, que, donde, valor,
                                    orden or "seq_cst"))
        yield hechos, registros


def sin_vueltas(flechas):
    return all(a is not b for a, b in cierre(flechas))


def segun_la_norma(variables, hilos):
    """Las ejecuciones que admite la norma, con sus carreras."""
    for hechos, registros in todos_los_accesos(variables, hilos):
        leen = [h for h in hechos if h.que == "lee"]
        escriben = [h for h in hechos if h.que == "escribe"]
        candidatas = [[e for e in escriben
                       if (e.donde, e.valor) == (l.donde, l.valor)]
                      for l in leen]
        for elegidas in itertools.product(*candidatas):
            viene_de = dict(zip(leen, elegidas))
            antes = ocurre_antes(hechos, viene_de)
            antes |= {(i, h) for i in hechos for h in hechos
                      if i.hilo == 0 < h.hilo}
            if (sin_vueltas(antes)
                    and lee_lo_ultimo(leen, escriben, viene_de, antes)
                    and any(coherente(viene_de, antes, orden)
                            for orden in ordenes_de_escritura(escriben))):
                yield registros, carreras(hechos, antes)


def lee_lo_ultimo(leen, escriben, viene_de, antes):
    """Una lectura normal da la última escritura que ocurre antes."""
    def tapada(escrita, leida):
        return any(e.donde == leida.donde and (escrita, e) in antes
                   and (e, leida) in antes for e in escriben)
    return all((viene_de[l], l) in antes and not tapada(viene_de[l], l)
               for l in leen if l.orden == "normal")


def ordenes_de_escritura(escriben):
    """Las escrituras de cada variable van en fila. Todas las filas."""
    por_sitio = {}
    for e in escriben:
        por_sitio.setdefault(e.donde, []).append(e)
    filas = map(itertools.permutations, por_sitio.values())
    for eleccion in itertools.product(*filas):
        yield {par for fila in eleccion
               for par in itertools.combinations(fila, 2)}


def coherente(viene_de, antes, detras):
    """Ninguna variable vuelve atrás, y las `seq_cst` caben en una fila."""
    adelanta = {(l, b) for l, e in viene_de.items()
                for a, b in detras if a is e}
    leidas = {(e, l) for l, e in viene_de.items()}
    una_variable = detras | adelanta | leidas
    las_mismas = {(a, b) for a, b in antes if a.donde == b.donde}
    en_fila = {(a, b) for a, b in antes | cierre(una_variable)
               if a.orden == b.orden == "seq_cst"}
    return (sin_vueltas(las_mismas | una_variable)
            and sin_vueltas(en_fila))


def en_una_fila(variables, hilos):
    """Todas las maneras de turnarse, y si dos que chocan van seguidos."""
    def sigue(memoria, leidos, fila):
        parados = True
        for h, hilo in enumerate(hilos):
            hechos, _ = accesos(hilo, leidos[h])
            lleva = sum(quien == h for quien, *_ in fila)
            if lleva == len(hechos):
                continue
            parados = False
            que, donde, valor, _ = hechos[lleva]
            if que == "escribe":
                despues, ahora = memoria | {donde: valor}, leidos
            else:
                despues, ahora = memoria, list(leidos)
                ahora[h] = leidos[h] + [memoria[donde]]
            yield from sigue(despues, ahora, fila + [(h, que, donde)])
        if parados:
            registros = {}
            for hilo, suyos in zip(hilos, leidos):
                registros |= accesos(hilo, suyos)[1]
            yield registros, any(chocan(a, b)
                                 for a, b in itertools.pairwise(fila))

    def chocan(a, b):
        return (a[0] != b[0] and a[2] == b[2] and "escribe" in (a[1], b[1])
                and variables[a[2]][1] == "normal")

    principio = {nombre: valor for nombre, (valor, _) in variables.items()}
    yield from sigue(principio, [[] for _ in hilos], [])


def finales(ejecuciones):
    textos = {" ".join(f"{r}={v}" for r, v in sorted(registros.items()))
              for registros, _ in ejecuciones}
    return sorted(textos)


def cuenta(ruta):
    variables, hilos = lee(open(ruta).read())
    fila = list(en_una_fila(variables, hilos))
    norma = list(segun_la_norma(variables, hilos))
    print(ruta)
    con_carrera = sum(tocan for _, tocan in fila)
    print(f"  en una fila, {len(fila)} maneras"
          + (f", {con_carrera} con una carrera" if con_carrera else ""))
    for final in finales(fila):
        print(f"      {final}")
    malas = [mala for _, suyas in norma for mala in suyas]
    if malas:
        a, b = malas[0]
        print("  según la norma, no significa nada")
        print(f"      carrera en `{a.donde}`, hilos {a.hilo} y {b.hilo}")
        return
    print("  según la norma")
    for final in finales(norma):
        print(f"      {final}")


for ruta in sys.argv[1:]:
    cuenta(ruta)
