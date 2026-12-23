import tokenize

with open("mitad.py") as fuente:
    piezas = tokenize.generate_tokens(fuente.readline)
    print([pieza.string for pieza in piezas][8:15])
