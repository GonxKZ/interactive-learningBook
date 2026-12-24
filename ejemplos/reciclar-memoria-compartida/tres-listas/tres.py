"""Busca una manera de liberar por épocas un nodo que alguien todavía usa."""
import sys

ULTIMA = 9  # Aquí se deja de adelantar la época, para que haya un final.
SIN_MIRAR = set()  # Quién se fía de la época que leyó y no la vuelve a mirar.


# region: entrar
def entrar(hilo, paso, m):
    """Tres pasos: leer la época, anunciarla y mirar si sigue siendo esa."""
    if paso == 0:
        return f"{hilo} lee la época, {m['época']}", 1, {"mía" + hilo: m["época"]}
    if paso == 1:
        mia = m["mía" + hilo]
        return f"{hilo} anuncia que está en la {mia}", 2, {"dentro" + hilo: mia}
    if hilo not in SIN_MIRAR and m["época"] != m["mía" + hilo]:
        return f"{hilo} ve que ha cambiado", 0, {}
    return f"{hilo} entra", 3, {}
# endregion


# region: hilos
def ana(paso, m, listas):
    """Entra, lee la dirección del nodo si sigue enganchado, lo usa y sale."""
    if paso < 3:
        return entrar("Ana", paso, m)
    if paso == 3 and m["enganchado"]:
        return "Ana lee la dirección del nodo", 4, {}
    if paso == 4:
        return "Ana usa el nodo", 5, {"mal": m["libre"]}
    if paso in (3, 5):
        return "Ana sale", 6, {"dentroAna": None}


def blas(paso, m, listas):
    """Entra, retira el nodo y sale. Luego entra y sale, y va vaciando listas."""
    if paso < 3:
        return entrar("Blas", paso, m)
    if paso == 3 and m["enganchado"]:
        return "Blas desengancha el nodo", 4, {"enganchado": False}
    if paso == 4:
        lista = m["míaBlas"] % listas
        return f"Blas lo guarda en la lista {lista}", 5, {"lista": lista}
    if paso == 3 and not m["libre"] and m["míaBlas"] % listas == m["lista"]:
        if m["míaBlas"] != m["retirado"]:
            return f"Blas vacía la lista {m['lista']}", 5, {"libre": True}
    if paso in (3, 5):
        retirado = m["retirado"] or m["míaBlas"]
        return "Blas sale", 0, {"dentroBlas": None, "retirado": retirado}


def reloj(paso, m, listas):
    """Adelanta la época si todos los que están dentro han visto la de ahora."""
    if paso == 0 and m["época"] < ULTIMA:
        return "", 1, {"vista": m["época"]}
    if paso in (1, 2):
        dentro = m["dentroAna" if paso == 1 else "dentroBlas"]
        return "", paso + 1 if dentro in (None, m["vista"]) else 0, {}
    if paso == 3:
        return f"        la época pasa a ser la {m['vista'] + 1}", 0, {"época": m["vista"] + 1}
# endregion


def busca(listas):
    m = {"época": 6, "vista": 6, "enganchado": True, "libre": False, "mal": False,
         "lista": None, "retirado": None}
    m |= {q + h: None for q in ("mía", "dentro") for h in ("Ana", "Blas")}
    principio = ((0, 0, 0), tuple(m.values()))
    visto, cola = {principio: None}, [principio]
    for estado in cola:
        pasos, valores = estado
        ahora = dict(zip(m, valores))
        if ahora["mal"]:
            camino = []
            while visto[estado]:
                texto, estado = visto[estado]
                camino.append(texto)
            return len(visto), [t for t in camino[::-1] if t]
        for h, hilo in enumerate((ana, blas, reloj)):
            sigue = hilo(pasos[h], ahora, listas)
            if sigue:
                texto, paso, cambios = sigue
                otro = (pasos[:h] + (paso,) + pasos[h + 1:], tuple((ahora | cambios).values()))
                if otro not in visto:
                    visto[otro] = (texto, estado)
                    cola.append(otro)
    return len(visto), None


def cuenta(caso, listas):
    estados, camino = busca(listas)
    print(f"{caso}: {'falla' if camino else f'bien en los {estados} estados'}")
    for texto in camino or []:
        print("   ", texto)


if sys.argv[1:] == ["sin-mirar"]:
    for hilo in ("Ana", "Blas"):
        SIN_MIRAR = {hilo}
        cuenta(f"Con 3 listas, y {hilo} sin volver a mirar la época", 3)
else:
    for listas in (2, 3):
        cuenta(f"Con {listas} listas", listas)
