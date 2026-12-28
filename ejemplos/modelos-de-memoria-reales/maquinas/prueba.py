"""Lee pruebas de tornasol escritas en columnas, una por hilo."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Paso:
    hilo: int
    puesto: int            # cuál es, dentro de su hilo
    que: str               # lee, escribe o el nombre de una valla
    donde: str = ""        # la variable
    valor: int = 0         # si escribe
    registro: str = ""     # si lee
    como: str = ""         # xchg, ldar, stlr, ldapr
    direccion: str = ""    # el registro que dice dónde está
    condicion: str = ""    # el registro que decide si se hace


def un_paso(hilo, puesto, texto):
    condicion = como = ""
    if texto.startswith("si "):
        condicion, texto = texto[3:].split(": ")
    if " = " not in texto:
        return Paso(hilo, puesto, texto)
    if texto.split()[0] in ("xchg", "ldar", "stlr", "ldapr"):
        como, texto = texto.split(maxsplit=1)
    a, de = texto.split(" = ")
    if de.isdigit():
        return Paso(hilo, puesto, "escribe", a, int(de), como=como,
                    condicion=condicion)
    donde, _, direccion = de.partition("[")
    return Paso(hilo, puesto, "lee", donde, registro=a, como=como,
                direccion=direccion.rstrip("]"), condicion=condicion)


def lee_archivo(ruta):
    """Da (nombre, hilos, lo que se busca) de cada prueba."""
    for trozo in open(ruta).read().strip().split("\n\n"):
        cabeza, *filas = trozo.splitlines()
        nombre, busca = cabeza.split(": ")
        columnas = zip(*([c.strip() for c in f.split("|")] for f in filas))
        hilos = [[un_paso(h, i, t) for i, t in enumerate(filter(None, c))]
                 for h, c in enumerate(columnas)]
        yield nombre, hilos, frozenset(busca.split())


def acaban(hilos, memoria):
    """Cómo queda lo que han escrito dos hilos distintos."""
    escriben = {}
    for paso in (p for hilo in hilos for p in hilo if p.que == "escribe"):
        escriben.setdefault(paso.donde, set()).add(paso.hilo)
    return {f"{d}={memoria[d]}" for d, h in escriben.items() if len(h) > 1}
