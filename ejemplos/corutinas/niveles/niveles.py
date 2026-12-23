import sys

# region: recorre
def recorre(arbol):
    if arbol is not None:
        izquierda, clave, derecha = arbol
        yield from recorre(izquierda)
        yield clave
        yield from recorre(derecha)
# endregion

def equilibrado(claves):
    if not claves:
        return None
    m = len(claves) // 2
    return equilibrado(claves[:m]), claves[m], equilibrado(claves[m + 1:])

def en_fila(n):
    arbol = None
    for clave in range(n):
        arbol = (arbol, clave, None)
    return arbol

# region: cuenta
veces = 0

def al_ceder(codigo, desplazamiento, valor):
    global veces
    veces += codigo is recorre.__code__

avisos = sys.monitoring
avisos.use_tool_id(0, "cuenta")
avisos.register_callback(0, avisos.events.PY_YIELD, al_ceder)
avisos.set_events(0, avisos.events.PY_YIELD)
# endregion

for nombre, arbol in (("equilibrado", equilibrado(list(range(511)))), ("en fila", en_fila(511))):
    veces = 0
    claves = sum(1 for _ in recorre(arbol))
    print(f"{nombre}: {claves} claves y {veces} paradas")
