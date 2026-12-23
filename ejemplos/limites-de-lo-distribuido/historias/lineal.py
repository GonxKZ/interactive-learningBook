"""Busca un orden de una en una que explique lo que vieron."""

from historia import lee


# region: orden
def ordena(ops, antes):
    """`antes(a, b)` dice si `a` tiene que ir delante de `b`. Devuelve un
    orden en el que cada lectura ve lo último que se escribió, o None."""
    callejones, probadas = set(), 0

    def sigue(quedan, datos):
        nonlocal probadas
        if not quedan:
            return []
        if (quedan, datos) in callejones:
            return None
        probadas += 1
        for op in quedan:
            if any(antes(otra, op) for otra in quedan if otra != op):
                continue                      # hay otra que va delante
            ahora = dict(datos)
            if op.que == "lee" and ahora.get(op.dato, 0) != op.valor:
                continue                      # no pudo leer eso aquí
            if op.que == "escribe":
                ahora[op.dato] = op.valor
            resto = sigue(quedan - {op}, frozenset(ahora.items()))
            if resto is not None:
                return [op, *resto]
        callejones.add((quedan, datos))
        return None

    orden = sigue(frozenset(ops), frozenset())
    ordena.probadas = probadas
    return orden


def lineal(ops):
    """Si una acaba antes de que la otra empiece, va delante."""
    return ordena(ops, lambda a, b: a.recibe < b.pide)
# endregion


def corto(op):
    return f"{op.dato}{'=' if op.que == 'escribe' else '?'}{op.valor}"


HISTORIAS = {
    "se pisan, y vale lo nuevo": """
ana  x=1-------
bea     x?1--
""",
    "se pisan, y vale lo viejo": """
ana  x=1-------
bea     x?0--
""",
    "ya había acabado de escribir": """
ana  x=1--
bea         x?0--
""",
    "lo nuevo y después lo viejo": """
ana  x=1----------------
bea     x?1--
caro           x?0--
""",
}

if __name__ == "__main__":
    for titulo, texto in HISTORIAS.items():
        orden = lineal(lee(texto))
        print(f"{titulo}{texto}", end="")
        print("  →", ", ".join(f"{op.quien} {corto(op)}" for op in orden)
              if orden else "no hay ningún orden", "\n")
