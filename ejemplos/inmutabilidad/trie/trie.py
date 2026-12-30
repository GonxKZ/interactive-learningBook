import tracemalloc
from zlib import crc32

VACIO = (0, ())

# region: busca
def busca(nodo, clave):
    """Un nodo son un mapa de 32 bits y una tupla con un hueco por cada bit a uno."""
    h = crc32(clave.encode())
    while True:
        mapa, huecos = nodo
        bit = 1 << (h & 31)
        if not mapa & bit:
            return None
        hueco = huecos[(mapa & (bit - 1)).bit_count()]
        if isinstance(hueco[0], str):
            return hueco[1] if hueco[0] == clave else None
        nodo, h = hueco, h >> 5
# endregion

creados = 0

def nodo_nuevo(mapa, huecos):
    global creados
    creados += 1
    return mapa, huecos

# region: pone
def pone(nodo, clave, valor, nivel=0):
    mapa, huecos = nodo
    bit = 1 << (crc32(clave.encode()) >> 5 * nivel & 31)
    i = (mapa & (bit - 1)).bit_count()
    if not mapa & bit:
        return nodo_nuevo(mapa | bit, huecos[:i] + ((clave, valor),) + huecos[i:])
    hueco = huecos[i]
    if not isinstance(hueco[0], str):
        hueco = pone(hueco, clave, valor, nivel + 1)
    elif hueco[0] == clave:
        hueco = (clave, valor)
    else:
        hueco = pone(pone(VACIO, *hueco, nivel + 1), clave, valor, nivel + 1)
    return nodo_nuevo(mapa, huecos[:i] + (hueco,) + huecos[i + 1:])
# endregion

if __name__ == "__main__":
    # region: uso
    t = VACIO
    for palabra in ("cama", "mesa", "silla", "lámpara"):
        h = crc32(palabra.encode())
        print(f"{palabra:8} {h & 31:2} {h >> 5 & 31:2} {h >> 10 & 31:2}")
        t = pone(t, palabra, len(palabra))
    print(f"mapa de la raíz: {t[0]:032b}, con {len(t[1])} huecos")
    print("silla vale", busca(t, "silla"), "y alfombra,", busca(t, "alfombra"))
    # endregion

    for n in (1_000, 100_000):
        t = VACIO
        for i in range(n):
            t = pone(t, f"clave {i}", i)
        creados = 0
        for i in range(1000):
            pone(t, f"nueva {i}", i)
        print(f"con {n} claves, una nueva crea {creados / 1000:.1f} nodos")

    d = {f"clave {i}": i for i in range(100_000)}
    tracemalloc.start()
    copia = dict(d)
    _, de_copia = tracemalloc.get_traced_memory()
    tracemalloc.reset_peak()
    antes, _ = tracemalloc.get_traced_memory()
    versiones = [pone(t, f"nueva {i}", i) for i in range(1000)]
    ahora, _ = tracemalloc.get_traced_memory()
    print(f"copiar el diccionario de Python: {de_copia / 1e6:.1f} millones de bytes")
    print(f"mil versiones del trie: {(ahora - antes) / 1e6:.1f} millones")
