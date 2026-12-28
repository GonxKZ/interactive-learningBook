# region: programa
PROGRAMA = [
    ("resto", "r", "i", 10),   # 0   r = i % 10
    ("si cero", "r", 4),       # 1   si r es 0, a la 4
    ("suma", "s", "s", "i"),   # 2   s = s + i
    ("salta", 5),              # 3   a la 5
    ("resta", "s", "s", "i"),  # 4   s = s - i
    ("suma", "i", "i", 1),     # 5   i = i + 1
    ("menor", "c", "i", "n"),  # 6   c = i < n
    ("si no cero", "c", 0),    # 7   si c no es 0, a la 0
]
# endregion

CUENTAS = {
    "suma": lambda x, y: x + y,
    "resta": lambda x, y: x - y,
    "resto": lambda x, y: x % y,
    "menor": lambda x, y: int(x < y),
}
SIGNOS = {"suma": "+", "resta": "-", "resto": "%", "menor": "<"}


def valor(v, x):
    return v[x] if isinstance(x, str) else x


# region: paso
def paso(v, lugar, traza):
    """Hace una instrucción. Si se está grabando, la apunta en la traza."""
    que, *resto = PROGRAMA[lugar]
    if que in CUENTAS:
        donde, x, y = resto
        v[donde] = CUENTAS[que](valor(v, x), valor(v, y))
        if traza is not None:
            traza.append((que, donde, x, y))
        return lugar + 1
    if que == "salta":
        return resto[0]
    cual, destino = resto
    es_cero = v[cual] == 0
    salta = es_cero == (que == "si cero")
    if traza is not None:
        traza.append(("guarda", cual, es_cero, lugar + 1 if salta else destino))
    return destino if salta else lugar + 1
# endregion


# region: ejecuta
def ejecuta_traza(v, traza, cuenta):
    """Da vueltas hasta que falla una guarda, y dice por dónde seguir."""
    while True:
        for que, a, b, c in traza:
            if que != "guarda":
                v[a] = CUENTAS[que](valor(v, b), valor(v, c))
            elif (v[a] == 0) != b:
                cuenta["salidas"] += 1
                return c
        cuenta["vueltas enteras en la traza"] += 1
# endregion


def ejecuta(v, umbral):
    cuenta = {"vueltas enteras en la traza": 0, "salidas": 0}
    lugar, veces, traza, grabando = 0, 0, None, False
    while lugar < len(PROGRAMA):
        siguiente = paso(v, lugar, traza if grabando else None)
        if siguiente == 0:
            veces += 1
            grabando = False
            if traza is not None:
                siguiente = ejecuta_traza(v, traza, cuenta)
            elif veces == umbral:
                traza, grabando = [], True
        lugar = siguiente
    return traza, cuenta


v = {"i": 0, "s": 0, "n": 1000}
traza, cuenta = ejecuta(v, 3)
for que, a, b, c in traza:
    if que == "guarda":
        print(f"  guarda {a} {'==' if b else '!='} 0{'':8}si no, a la {c}")
    else:
        print(f"  {a} = {b} {SIGNOS[que]} {c}")
print("  otra vez desde el principio\n")
print("s =", v["s"], "|", ", ".join(f"{cuantas} {que}" for que, cuantas in cuenta.items()))
