from zlib import crc32

from trie import VACIO


def busca(nodo, clave):
    h, nivel = crc32(clave.encode()), 0
    while True:
        mapa, huecos = nodo
        # region: busca
        if nivel == 7:
            return next((valor for otra, valor in huecos if otra == clave), None)
        # endregion
        bit = 1 << (h >> 5 * nivel & 31)
        if not mapa & bit:
            return None
        hueco = huecos[(mapa & (bit - 1)).bit_count()]
        if isinstance(hueco[0], str):
            return hueco[1] if hueco[0] == clave else None
        nodo, nivel = hueco, nivel + 1


def pone(nodo, clave, valor, nivel=0):
    mapa, huecos = nodo
    # region: pone
    if nivel == 7:
        otras = tuple(pareja for pareja in huecos if pareja[0] != clave)
        return 0, (*otras, (clave, valor))
    # endregion
    bit = 1 << (crc32(clave.encode()) >> 5 * nivel & 31)
    i = (mapa & (bit - 1)).bit_count()
    if not mapa & bit:
        return mapa | bit, (*huecos[:i], (clave, valor), *huecos[i:])
    hueco = huecos[i]
    if not isinstance(hueco[0], str):
        hueco = pone(hueco, clave, valor, nivel + 1)
    elif hueco[0] == clave:
        hueco = (clave, valor)
    else:
        hueco = pone(pone(VACIO, *hueco, nivel + 1), clave, valor, nivel + 1)
    return mapa, (*huecos[:i], hueco, *huecos[i + 1:])


t = VACIO
for palabra in ("cama", "descosido", "limosnador", "mesa"):
    t = pone(t, palabra, len(palabra))
for palabra in ("cama", "descosido", "limosnador", "mesa", "silla"):
    print(palabra, busca(t, palabra))
