"""Lo que queda en el archivo cuando dos escriben en el mismo sitio."""

TROZO, COPIAS = 8, 3


# region: escribe
def escribe(archivo, orden, sitio, datos, falla=None):
    """Una escritura que pasa de un trozo a otro se parte en dos, y la
    primaria de cada trozo le da un turno a la suya."""
    for cual in range(len(archivo)):
        desde, hasta = cual * TROZO, (cual + 1) * TROZO
        parte = datos[max(0, desde - sitio):max(0, hasta - sitio)]
        if parte:
            dentro = max(0, sitio - desde)
            orden[cual].append((dentro, parte, falla))


def aplica(archivo, orden):
    """Todas las copias de un trozo escriben en el orden de su primaria."""
    for trozo, turnos in zip(archivo, orden):
        for dentro, parte, falla in turnos:
            for numero, copia in enumerate(trozo):
                if numero != falla:
                    copia[dentro:dentro + len(parte)] = parte
# endregion


def nuevo():
    return [[bytearray(b"." * TROZO) for _ in range(COPIAS)]
            for _ in range(2)]


def ensena(titulo, archivo):
    print(titulo)
    copias = [" ".join(trozo[n].decode() for trozo in archivo)
              for n in range(COPIAS)]
    for numero, copia in enumerate(copias):
        print(f"  copia {numero + 1}: {copia}")


uno = nuevo(), [[], []]
escribe(*uno, 4, b"AAAAAAAA")
aplica(*uno)
ensena("escribe A, sola", uno[0])

dos = nuevo(), [[], []]
escribe(*dos, 4, b"AAAAAAAA")
escribe(*dos, 4, b"BBBBBBBB")
dos[1][1].reverse()          # a la primaria del segundo le llega antes B
aplica(*dos)
ensena("escriben A y B a la vez, y las dos salen bien", dos[0])

tres = nuevo(), [[], []]
escribe(*tres, 4, b"AAAAAAAA", falla=1)
aplica(*tres)
ensena("escribe A, y la copia 2 falla", tres[0])
