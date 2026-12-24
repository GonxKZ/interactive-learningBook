"""Prueba todos los órdenes en que pueden mezclarse los pasos de dos hilos."""

# region: hilos
SIN_MIRAR = [
    "t = vigente",
    "tarda: anuncio = t",
    "barrera",
    "usa: t",
]
SIN_BARRERA = [
    "t = vigente",
    "tarda: anuncio = t",
    "si: vigente != t",
    "usa: t",
]
ENTERO = [
    "t = vigente",
    "tarda: anuncio = t",
    "barrera",
    "si: vigente != t",
    "usa: t",
]
ESCRITOR = [
    "vigente = 'nueva'",
    "si: anuncio == 'vieja'",
    "libera: 'vieja'",
]
# endregion


# region: pasos
def siguientes(estado, hilos):
    """Los estados a los que se puede llegar con un paso de alguien."""
    donde, memoria, cola, libres = estado
    ve = dict(memoria)
    if cola:  # lo que el lector ha escrito y todavía no ha salido
        (nombre, valor), *resto = cola
        yield "sale el anuncio", (donde, fija(ve | {nombre: valor}), tuple(resto), libres)
    for h, pasos in enumerate(hilos):
        if donde[h] == len(pasos):
            continue
        orden, _, resto = pasos[donde[h]].rpartition(": ")
        nuevas, cola2, libres2, va = dict(ve), cola, libres, donde[h] + 1
        if orden == "" and resto == "barrera":
            if cola:
                continue
        elif orden == "":
            nombre, valor = resto.split(" = ")
            nuevas[nombre] = eval(valor, {}, ve)
        elif orden == "tarda":
            nombre, valor = resto.split(" = ")
            cola2 = (*cola, (nombre, eval(valor, {}, ve)))
        elif orden == "si":  # se rinde: vuelve a empezar o deja la vieja para luego
            va = len(pasos) if eval(resto, {}, ve) else va
        elif orden == "libera":
            libres2 = libres | {eval(resto, {}, ve)}
        elif eval(resto, {}, ve) in libres:
            va = "lee memoria liberada"
        siguiente = tuple(va if i == h else d for i, d in enumerate(donde))
        yield f"{'lector' if h == 0 else 'escritor':<9} {pasos[donde[h]]}", (
            siguiente, fija(nuevas), cola2, libres2)
# endregion


def fija(ve):
    return tuple(sorted(ve.items()))


def busca(lector):
    """El camino más corto hasta un fallo, o cuántos estados hay si no lo hay."""
    principio = ((0, 0), fija({"vigente": "vieja", "anuncio": None, "t": None}), (), frozenset())
    visto = {principio: None}
    cola = [principio]
    for estado in cola:
        if "lee memoria liberada" in estado[0]:
            camino = []
            while visto[estado]:
                paso, estado = visto[estado]
                camino.append(paso)
            return len(visto), camino[::-1]
        for paso, otro in siguientes(estado, [lector, ESCRITOR]):
            if otro not in visto:
                visto[otro] = (paso, estado)
                cola.append(otro)
    return len(visto), None


for nombre, lector in [
    ("Anunciar y usar", SIN_MIRAR),
    ("Anunciar, volver a mirar y usar", SIN_BARRERA),
    ("Anunciar, esperar, volver a mirar y usar", ENTERO),
]:
    estados, camino = busca(lector)
    print(f"{nombre}: {'falla' if camino else f'bien en los {estados} estados'}")
    for paso in camino or []:
        print("   ", paso)
