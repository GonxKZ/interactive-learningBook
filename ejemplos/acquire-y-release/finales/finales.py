"""Los finales de un programa pequeño con hilos: en una sola fila, según
la norma y, si cambian, según la de 2011. Es `enumerar.py`, y además sabe
de vallas, de sumas atómicas y de valores que no salen de ninguna parte."""
import itertools
import re
import sys

SUELTA = {"release", "acq_rel", "seq_cst"}
RECOGE = {"acquire", "acq_rel", "seq_cst"}


class Hecho:
    """Un acceso. Una suma lee y escribe, y una valla no hace ni lo uno ni
    lo otro. `usa` son las lecturas que deciden si se escribe, y qué."""
    def __init__(self, hilo, donde, lee, escribe, orden, usa=()):
        self.hilo, self.donde, self.orden = hilo, donde, orden
        self.lee, self.escribe, self.usa = lee, escribe, usa


def programa(texto):
    variables, hilos, de_mas = {}, [], set()
    for linea in texto.splitlines():
        sangra, linea = len(linea) - len(linea.lstrip()), linea.strip()
        if linea.startswith("hilo"):
            hilos.append([])
        elif linea.startswith("probar"):
            de_mas.add(int(linea.split()[1]))
        elif hilos and linea:
            hilos[-1].append((sangra, linea))
        elif linea:
            nombre, valor, clase = re.match(r"(\w+) = (\d+), (\w+)",
                                            linea).groups()
            variables[nombre] = (int(valor), clase)
    return variables, hilos, de_mas


def hechos_de(numero, hilo, variables, dan):
    """Lo que hace un hilo si sus lecturas dan esos valores."""
    registros, de_donde, hechos, salta = {}, {}, [], None
    dan, decide = iter(dan), []
    for sangra, linea in hilo:
        if salta is not None and sangra > salta:
            continue
        salta = None
        if si := re.match(r"si (\w+) == (\d+):", linea):
            decide.append(de_donde[si[1]])
            if registros[si[1]] != int(si[2]):
                salta = sangra
            continue
        linea, _, orden = linea.partition(", ")
        orden = orden or "seq_cst"
        if linea == "valla":
            hechos.append(Hecho(numero, None, None, None, orden))
        elif suma := re.match(r"(?:(\w+) = )?(\w+) \+= (\d+)", linea):
            leido = next(dan, 0)
            hechos.append(Hecho(numero, suma[2], leido,
                                leido + int(suma[3]), orden, tuple(decide)))
            if suma[1]:
                registros[suma[1]] = leido
                de_donde[suma[1]] = hechos[-1]
        else:
            a, de = linea.split(" = ")
            if a in variables:
                orden = "normal" if variables[a][1] == "normal" else orden
                usa = tuple(decide) + ((de_donde[de],) if de in de_donde
                                       else ())
                valor = registros[de] if de in registros else int(de)
                hechos.append(Hecho(numero, a, None, valor, orden, usa))
            else:
                orden = "normal" if variables[de][1] == "normal" else orden
                registros[a] = next(dan, 0)
                hechos.append(Hecho(numero, de, registros[a], None, orden))
                de_donde[a] = hechos[-1]
    return hechos, registros


def cierre(flechas):
    todas = set(flechas)
    while nuevas := {(a, d) for a, b in todas
                     for c, d in todas if b is c} - todas:
        todas |= nuevas
    return todas


def sin_vueltas(flechas):
    return all(a is not b for a, b in cierre(flechas))


# region: sincroniza
def secuencia(escritura, detras, de_2011):
    """La escritura y las sumas que van justo detrás en su variable."""
    fila = [escritura]
    for otra in detras:
        suya = de_2011 and otra.hilo == escritura.hilo
        if otra.lee is None and not suya:
            break
        fila.append(otra)
    return fila


def sincroniza(a, b, en_su_hilo, viene_de, filas, de_2011):
    """Si `a` suelta, `b` recoge, y `b` ha leído de la secuencia de `a`."""
    if a.orden not in SUELTA or b.orden not in RECOGE:
        return False
    # Una valla se apoya en las escrituras que lleva detrás en su hilo, y
    # en las lecturas que lleva delante.
    escriben = [a] if a.donde else [h for h in en_su_hilo(a, "detrás")
                                    if h.escribe is not None]
    leen = [b] if b.donde else [h for h in en_su_hilo(b, "delante")
                                if h.lee is not None]
    for escritura in escriben:
        if escritura.escribe is None or escritura.orden == "normal":
            continue
        fila = filas[escritura.donde]
        detras = fila[fila.index(escritura) + 1:]
        suyas = secuencia(escritura, detras, de_2011)
        if any(viene_de.get(leida) in suyas for leida in leen):
            return True
    return False
# endregion


def ejecuciones(variables, hilos, de_mas, de_2011):
    """Las que admite la norma, con sus carreras y si algo sale de la nada."""
    texto = "\n".join(linea for hilo in hilos for _, linea in hilo)
    valores = {int(v) for v in re.findall(r" = (\d+)", texto)} | de_mas
    valores |= {valor for valor, _ in variables.values()}
    for _ in re.findall(r"\+=", texto):
        valores |= {v + int(n) for v in set(valores)
                    for n in re.findall(r"\+= (\d+)", texto)}
    posibles = []
    for numero, hilo in enumerate(hilos, 1):
        leen = sum("+=" in linea or bool(re.match(
            r"\w+ = [a-z]\w*", linea)) and linea.split(" = ")[0]
            not in variables for _, linea in hilo)
        vistos = {}
        for dan in itertools.product(sorted(valores), repeat=leen):
            hechos, registros = hechos_de(numero, hilo, variables, dan)
            clave = tuple((h.donde, h.lee, h.escribe) for h in hechos)
            vistos[clave] = (hechos, registros)
        posibles.append(list(vistos.values()))
    for eleccion in itertools.product(*posibles):
        principio = [Hecho(0, v, None, valor, "inicio")
                     for v, (valor, _) in variables.items()]
        hechos = principio + [h for suyos, _ in eleccion for h in suyos]
        registros = {k: v for _, suyo in eleccion for k, v in suyo.items()}
        for viene_de, filas in repartos(hechos):
            if (malas := examina(hechos, [s for s, _ in eleccion], viene_de,
                                 filas, de_2011)) is not None:
                yield registros, malas, de_la_nada(hechos, viene_de)


def repartos(hechos):
    """De qué escritura lee cada uno, y en qué orden se ha escrito cada
    variable. Una suma va justo detrás de lo que ha leído."""
    leen = [h for h in hechos if h.lee is not None]
    escriben = [h for h in hechos if h.escribe is not None]
    por_sitio = {}
    for h in escriben:
        por_sitio.setdefault(h.donde, []).append(h)
    candidatas = [[e for e in por_sitio[l.donde]
                   if e.escribe == l.lee and e is not l] for l in leen]
    ordenes = [[(sitio, [suyas[0], *resto])
                for resto in itertools.permutations(suyas[1:])]
               for sitio, suyas in por_sitio.items()]
    for elegidas in itertools.product(*candidatas):
        viene_de = dict(zip(leen, elegidas))
        for orden in itertools.product(*ordenes):
            filas = dict(orden)
            if all(filas[l.donde].index(l) == filas[l.donde].index(e) + 1
                   for l, e in viene_de.items() if l.escribe is not None):
                yield viene_de, filas


def examina(hechos, por_hilo, viene_de, filas, de_2011):
    """Las carreras de una ejecución, o `None` si no puede ocurrir."""
    secuenciado = {par for suyos in por_hilo
                   for par in itertools.combinations(suyos, 2)}

    def en_su_hilo(hecho, lado):
        return [b if lado == "detrás" else a for a, b in secuenciado
                if (a if lado == "detrás" else b) is hecho]

    cruzan = {(a, b) for a in hechos for b in hechos
              if a.hilo != b.hilo and 0 not in (a.hilo, b.hilo)
              and sincroniza(a, b, en_su_hilo, viene_de, filas, de_2011)}
    del_inicio = {(i, h) for i in hechos for h in hechos
                  if i.hilo == 0 < h.hilo}
    antes = cierre(secuenciado | cruzan) | del_inicio
    if not sin_vueltas(antes):
        return None
    detras = {par for fila in filas.values()
              for par in itertools.combinations(fila, 2)}
    adelanta = {(l, b) for l, e in viene_de.items()
                for a, b in detras if a is e and b is not l}
    coherencia = cierre(detras | adelanta
                        | {(e, l) for l, e in viene_de.items()})
    misma = {(a, b) for a, b in antes if a.donde == b.donde is not None}
    if not sin_vueltas(misma | coherencia):
        return None
    for leida, escrita in viene_de.items():
        tapada = any((escrita, e) in antes and (e, leida) in antes
                     for e in filas[leida.donde])
        if leida.orden == "normal" and (
                tapada or (escrita, leida) not in antes):
            return None
    if not caben_en_fila(hechos, secuenciado, cruzan, antes, coherencia,
                         de_2011):
        return None
    return [(a, b) for a, b in itertools.combinations(hechos, 2)
            if a.donde and a.donde == b.donde
            and (a.escribe is not None or b.escribe is not None)
            and "normal" in (a.orden, b.orden)
            and (a, b) not in antes and (b, a) not in antes]


def caben_en_fila(hechos, secuenciado, cruzan, antes, coherencia, de_2011):
    """Si las `seq_cst` se pueden poner en una fila."""
    en_orden = [h for h in hechos if h.orden == "seq_cst"]
    # region: fila
    if de_2011:
        manda = antes
    else:
        entre_dos = {(a, d) for a, b in secuenciado
                     for c, d in secuenciado if (b, c) in antes}
        manda = cierre(secuenciado | entre_dos | {
            (a, b) for a, b in cruzan if a.orden == b.orden == "seq_cst"})
    # endregion
    flechas = {(a, b) for a, b in manda if a in en_orden and b in en_orden}
    vallas = [h for h in en_orden if h.donde is None]
    for a, b in coherencia:
        desde = [a] * (a in en_orden) + [v for v in vallas
                                         if (v, a) in antes]
        hasta = [b] * (b in en_orden) + [v for v in vallas
                                         if (b, v) in antes]
        flechas |= set(itertools.product(desde, hasta))
    return sin_vueltas(flechas)


def de_la_nada(hechos, viene_de):
    """Si un valor se justifica a sí mismo."""
    return not sin_vueltas({(e, l) for l, e in viene_de.items()} | {
        (l, h) for h in hechos for l in h.usa})


def en_una_fila(variables, hilos):
    def sigue(memoria, dados, lleva):
        parados = True
        for h, hilo in enumerate(hilos):
            hechos, _ = hechos_de(h, hilo, variables, dados[h])
            if lleva[h] == len(hechos):
                continue
            parados = False
            hecho = hechos[lleva[h]]
            ahora, suyos, donde = memoria, list(dados), hecho.donde
            if hecho.lee is not None:
                suyos[h] = dados[h] + [memoria[donde]]
                hecho = hechos_de(h, hilo, variables, suyos[h])[0][lleva[h]]
            if hecho.escribe is not None:
                ahora = memoria | {donde: hecho.escribe}
            pasos = [n + (i == h) for i, n in enumerate(lleva)]
            yield from sigue(ahora, suyos, pasos)
        if parados:
            yield {r: v for h, hilo in enumerate(hilos) for r, v in
                   hechos_de(h, hilo, variables, dados[h])[1].items()}

    principio = {nombre: valor for nombre, (valor, _) in variables.items()}
    yield from sigue(principio, [[] for _ in hilos], [0] * len(hilos))


def escrito(registros):
    return " ".join(f"{r}={v}" for r, v in sorted(registros.items()))


def cuenta(ruta, solo_distintos):
    variables, hilos, de_mas = programa(open(ruta).read())
    columnas = {"en fila": {escrito(r) for r in
                            en_una_fila(variables, hilos)}}
    avisos, normales, raras = {}, set(), set()
    for nombre, de_2011 in (("norma", False), ("de 2011", True)):
        suyas = list(ejecuciones(variables, hilos, de_mas, de_2011))
        columnas[nombre] = {escrito(r) for r, _, _ in suyas}
        for r, _, raro in suyas:
            (raras if raro else normales).add(escrito(r))
        if carreras := [mala for _, malas, _ in suyas for mala in malas]:
            a, b = carreras[0]
            avisos[nombre] = (f"carrera en `{a.donde}`, "
                              f"hilos {a.hilo} y {b.hilo}")
            columnas[nombre] = None
    if (columnas["norma"] == columnas["de 2011"]
            and avisos.get("norma") == avisos.get("de 2011")):
        del columnas["de 2011"]
        avisos.pop("de 2011", None)
    print(f"{ruta:22}" + "".join(f"{nombre:>9}" for nombre in columnas))
    columnas = {n: suyos or set() for n, suyos in columnas.items()}
    for final in sorted(set().union(*columnas.values())):
        if solo_distintos and all(final in s for s in columnas.values()):
            continue
        marcas = "".join("        " + ("?" if nombre in avisos else
                                       "x" if final in suyos else "·")
                         for nombre, suyos in columnas.items())
        print(f"  {final:20}{marcas}"
              + ("   de la nada" if final in raras - normales else ""))
    for nombre, aviso in avisos.items():
        print(f"  {nombre}: {aviso}")


if __name__ == "__main__":
    for ruta in sys.argv[1:]:
        if not ruta.startswith("--"):
            cuenta(ruta, "--distintos" in sys.argv)
