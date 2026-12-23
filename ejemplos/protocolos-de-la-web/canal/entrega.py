"""El estado de un juego cada 50 ms, y el tercero se pierde. Ida de 28 ms, por un canal de cada clase."""

IDA, CADA = 28, 50
ENVIOS, PERDIDO = 8, 3


def llegadas(reintentos):
    """Cuándo llega cada mensaje, o None si nadie lo repite."""
    llegan = {n: (n - 1) * CADA + IDA for n in range(1, ENVIOS + 1)}
    if not reintentos:
        return llegan | {PERDIDO: None}
    # Quien envía lo repite cuando le han avisado tres veces de que falta.
    tercer_aviso = llegan[PERDIDO + 3] + IDA
    return llegan | {PERDIDO: tercer_aviso + IDA}


# region entregar
def entregar(llegan, en_orden):
    """Cuándo los ve el programa."""
    vistos, tope = {}, 0
    for n, cuando in llegan.items():
        if cuando is None:
            continue
        tope = max(tope, cuando)
        vistos[n] = tope if en_orden else cuando
    return vistos
# endregion entregar


for titulo, en_orden, reintentos in (
    ("ordenado y fiable", True, True),
    ("sin orden, fiable", False, True),
    ("sin orden y sin reintentos", False, False),
):
    vistos = entregar(llegadas(reintentos), en_orden)
    print(titulo)
    print("  se ve en el ms", "  ".join(f"{n}:{vistos.get(n, '-')}" for n in range(1, ENVIOS + 1)))
    ordenados = sorted(vistos.items(), key=lambda par: (par[1], par[0]))
    frescos, ultimo, silencio = 0, 0, 0
    for n, cuando in ordenados:
        if n > frescos:
            frescos = n
            silencio, ultimo = max(silencio, cuando - ultimo) if ultimo else 0, cuando
    print(f"  el rato más largo sin nada nuevo: {silencio} ms")
