# region: recorre
def recorre(puro, aplica, f, lista):
    """Llama a `f` con cada elemento, de izquierda a derecha, y junta los resultados en otra lista."""
    juntos = puro([])
    for x in lista:
        juntos = aplica(aplica(puro(lambda hechos: lambda y: hechos + [y]), juntos), f(x))
    return juntos
# endregion

# region: contador
# Una acción recibe el número por el que se va y da un resultado y el número siguiente.
def puro(a):
    return lambda n: (a, n)

def aplica(accion_f, accion_x):
    def accion(n):
        f, n = accion_f(n)
        x, n = accion_x(n)
        return f(x), n
    return accion

def numera(palabra):
    return lambda n: (f"{n}. {palabra}", n + 1)

print(recorre(puro, aplica, numera, ["leche", "pan", "té"])(1))
# endregion

# region: quizas
def puro_o_nada(a):
    return a

def aplica_o_nada(f, x):
    return None if f is None or x is None else f(x)

def a_numero(texto):
    return int(texto) if texto.lstrip("-").isdigit() else None

print(recorre(puro_o_nada, aplica_o_nada, a_numero, ["3", "-1", "4"]))
print(recorre(puro_o_nada, aplica_o_nada, a_numero, ["3", "uno", "4"]))
# endregion
