import re

# region: compila
def compila(texto, lugar, leido):
    """Traduce `a = …` leyendo cada pieza una sola vez. Da cada orden en cuanto la sabe."""
    piezas = iter(re.findall(r"\d+|\w+|[-+*=()]", texto) + [""])
    mira = next(piezas)

    def avanza():
        nonlocal mira
        antes, mira = mira, next(piezas, "")
        leido.append(antes)
        return antes

    def factor():
        if mira == "(":
            avanza()
            yield from suma()
            avanza()                  # el paréntesis de cerrar
        elif mira.isdigit():
            yield "numero", int(avanza())
        else:
            yield "valor", lugar[avanza()]

    def producto():
        yield from factor()
        while mira == "*":
            avanza()
            yield from factor()
            yield "por", None

    def suma():
        yield from producto()
        while mira in ("+", "-"):
            signo = avanza()
            yield from producto()
            yield {"+": "mas", "-": "menos"}[signo], None

    yield "direccion", lugar[avanza()]
    avanza()                          # el signo =
    yield from suma()
    yield "guarda", None
# endregion


lugar = {"a": 0, "x": 1, "y": 2}
for texto in ("a = x + 100", "a = x * (y - 1) + 3"):
    leido = []
    print(f"{texto}\n  {'ha leído':22}y escribe")
    for orden, dato in compila(texto, lugar, leido):
        print(f"  {' '.join(leido):22}{orden}{'' if dato is None else f' {dato}'}")
