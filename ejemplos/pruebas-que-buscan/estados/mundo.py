"""python3 mundo.py casilla|id|id-corto creadas

Prueba todo lo que se puede hacer con un mundo de tres casillas, y mira si quien sigue a una partícula la pierde."""

import sys

como, creadas = sys.argv[1], int(sys.argv[2])
# Con números cortos, las partículas 0 y 8 se llaman igual.
BITS_CORTO = 3


# region: pasos
def pasos(estado):
    """Todo lo que puede pasar a partir de un estado. `mundo` son las partículas, en orden."""
    mundo, sigo, nacidas = estado
    if len(mundo) < 3 and nacidas < creadas:
        yield f"nace la {nacidas}", (mundo + (nacidas,), sigo, nacidas + 1)
    for i, cual in enumerate(mundo):
        yield f"sigo a la {cual}", (mundo, (i, cual), nacidas)
        # La última pasa a ocupar el hueco.
        movido = mundo[:i] + mundo[-1:] + mundo[i + 1 :] if i < len(mundo) - 1 else mundo
        yield f"se quita la {cual}", (movido[:-1], sigo, nacidas)
# endregion


# region: ve
def ve(estado):
    """A qué partícula cree seguir. None si sabe que ya no está."""
    mundo, (casilla, cual), _ = estado
    if como == "casilla":
        return mundo[casilla] if casilla < len(mundo) else None
    apunte = (lambda n: n % 2**BITS_CORTO) if como == "id-corto" else (lambda n: n)
    return next((otra for otra in mundo if apunte(otra) == apunte(cual)), None)


def bien(estado):
    sigo = estado[1]
    return sigo is None or ve(estado) in (None, sigo[1])
# endregion


# region: recorre
def recorre(primero):
    """Todos los estados a los que se llega, del más cercano al más lejano. Para en el primero que está mal."""
    visto = {primero: None}
    cola = [primero]
    for estado in cola:
        if not bien(estado):
            return visto, estado
        for paso, otro in pasos(estado):
            if otro not in visto:
                visto[otro] = (paso, estado)
                cola.append(otro)
    return visto, None
# endregion


visto, malo = recorre(((), None, 0))
if malo is None:
    print(f"{len(visto)} estados, y en todos se cumple")
else:
    historia, estado = [], malo
    while visto[estado]:
        paso, estado = visto[estado]
        historia.append(paso)
    print(", ".join(reversed(historia)) + f". Y cree que es la {ve(malo)}")
