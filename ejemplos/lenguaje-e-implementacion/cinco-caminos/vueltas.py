"""El bucle de los doce, con un intérprete que graba la cuarta vuelta. Si se le pide, graba también lo que sigue a una
guarda que falla mucho."""
PROGRAMA = [
    ("resto", "r", "i", 10),  # 0   r = i % 10
    ("si cero", "r", 3),      # 1   si r es 0, a la 3
    ("suma", "s", "s", "i"),  # 2   s = s + i
    ("suma", "i", "i", 1),    # 3   i = i + 1
    ("menor", "c", "i", "n"), # 4   c = i < n
    ("si no cero", "c", 0),   # 5   si c no es 0, a la 0
]
CUENTAS = {"suma": lambda x, y: x + y, "resto": lambda x, y: x % y, "menor": lambda x, y: int(x < y)}


def interpreta(v, lugar, apunta=None):
    """Sigue desde `lugar` hasta el final de la vuelta. Apunta lo que hace, si se le da dónde."""
    while lugar < len(PROGRAMA):
        que, donde, *resto = PROGRAMA[lugar]
        lugar += 1
        if que in CUENTAS:
            x, y = (v[z] if isinstance(z, str) else z for z in resto)
            v[donde] = CUENTAS[que](x, y)
            if apunta is not None:
                apunta.append((que, donde, *resto))
            continue
        es_cero = v[donde] == 0
        salta = es_cero == (que == "si cero")
        if apunta is not None:
            apunta.append(("guarda", donde, es_cero, lugar if salta else resto[0]))
        if salta:
            lugar = resto[0]
        if lugar == 0:
            return True
    return False


def por_la_traza(v, traza, seguidas):
    """Una vuelta por la traza. Da la guarda que ha fallado, o nada si se ha dado entera."""
    for cual, (que, donde, *resto) in enumerate(traza):
        if que == "guarda":
            if (v[donde] == 0) != resto[0]:
                if cual in seguidas:
                    return por_la_traza(v, seguidas[cual], {})
                return cual
        else:
            x, y = (v[z] if isinstance(z, str) else z for z in resto)
            v[donde] = CUENTAS[que](x, y)
    return None


def ejecuta(n, tras=3, segunda_tras=None, cuenta_cada_una=False):
    v = {"i": 0, "s": 0, "n": n}
    traza, seguidas, fallos, enteras, salidas = None, {}, {}, 0, 0
    vueltas, sigue = 0, True
    while sigue:
        i = v["i"]
        if traza is None:
            apunta = [] if vueltas == tras else None
            sigue = interpreta(v, 0, apunta)
            traza, dice = apunta, "el intérprete" + ("" if apunta is None else ", y se graba")
        else:
            cual = por_la_traza(v, traza, seguidas)
            if cual is None:
                enteras, dice = enteras + 1, "la traza"
            else:
                salidas += 1
                fallos[cual] = fallos.get(cual, 0) + 1
                lugar = traza[cual][3]
                otra = [] if fallos[cual] == segunda_tras else None
                sigue = interpreta(v, lugar, otra)
                if otra is not None:
                    seguidas[cual] = otra
                dice = f"la traza hasta «{traza[cual][1]}», y el intérprete desde la {lugar}"
        vueltas += 1
        if cuenta_cada_una:
            print(f"i = {i:2}  {dice}")
    return v["s"], enteras, salidas


s, *_ = ejecuta(12, cuenta_cada_una=True)
print("s =", s)
print()
for nombre, segunda in (("con una traza", None), ("con otra en la guarda", 3)):
    s, enteras, salidas = ejecuta(1000, segunda_tras=segunda)
    print(f"mil vueltas {nombre}: s = {s}, {enteras} enteras y {salidas} salidas")
