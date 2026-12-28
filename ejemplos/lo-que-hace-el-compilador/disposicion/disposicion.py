"""Compila `cobrar` con un perfil tras otro. De cada uno dice en qué orden deja GCC sus trozos,
dónde puede saltar, y cuántos saltos da y cuántas líneas de la caché toca cada pedido.

Las direcciones van en bytes, desde el principio de la función. Las que empiezan por `a` son de la
parte que GCC pone aparte."""
import itertools
import re
import subprocess
import sys

LINEA = 64
# La función empieza en una línea de la caché, para que cuántas toca no dependa de la suerte. Con -g,
# el desensamblado dice de qué línea del programa sale cada instrucción.
OPCIONES = "-std=c++23 -O2 -g -Wall -Wextra -falign-functions=64 -no-pie -fno-pie".split()
COSAS = {"falta": "no quedan", "vale": "trae un vale", "fuera": "va fuera"}
PEDIDOS = [dict(zip(COSAS, cuales)) for cuales in itertools.product((False, True), repeat=3)]


def orden(*partes):
    return subprocess.run(partes, check=True, capture_output=True, text=True).stdout


# region: compila
def compila(perfil):
    """El perfil dice en cuántos pedidos de cada cien pasa cada cosa."""
    orden("rm", "-f", "cobrar.gcda")
    if perfil:
        orden("g++", *OPCIONES, "-fprofile-generate", "-c", "cobrar.cpp")
        orden("g++", "-no-pie", "-fprofile-generate", "cobrar.o", "tienda.o", "-o", "apunta")
        orden("./apunta", "entrena", *map(str, perfil))
    orden("g++", *OPCIONES, *(["-fprofile-use"] if perfil else []), "-c", "cobrar.cpp")
    orden("g++", "-no-pie", "cobrar.o", "tienda.o", "-o", "tienda")
# endregion


def de_que_dependen():
    """De cada línea de `cobrar.cpp`, la cosa que tiene que pasar para que se ejecute."""
    suyas, ahora = {}, None
    with open("cobrar.cpp", encoding="utf8") as programa:
        for numero, linea in enumerate(programa, 1):
            if linea.startswith("    }"):
                ahora = None
            suyas[numero] = ahora
            ahora = next((cosa for cosa, marca in COSAS.items() if marca in linea), ahora)
    return suyas


class Funcion:
    """`cobrar`, ya compilada, y por dónde pasa el procesador con cada pedido."""

    def __init__(self):
        self.mide, self.linea, self.salta, self.sitio = {}, {}, set(), {}
        parte, base, linea = None, 0, 0
        for renglon in orden("objdump", "-dl", "-w", "tienda").splitlines():
            if m := re.match(r"^([0-9a-f]+) <(\S*)>:$", renglon):
                parte = None if "cobrar" not in m[2] else "a" if "cold" in m[2] else ""
                base = int(m[1], 16)
                assert parte is None or base % LINEA == 0
            elif parte is None:
                continue
            elif m := re.search(r"cobrar\.cpp:(\d+)", renglon):
                linea = int(m[1])
            elif m := re.match(r"^\s*([0-9a-f]+):\t([0-9a-f ]+)\t(\S+)", renglon):
                donde = int(m[1], 16)
                self.mide[donde], self.linea[donde] = len(m[2].split()), linea
                self.sitio[donde] = parte, donde - base
                if m[3].startswith(("j", "ret")):
                    self.salta.add(donde)
        self.caminos = [[d for d in (int(x, 16) for x in renglon.split()) if d in self.mide]
                        for renglon in orden("./tienda", "traza").splitlines()]

    def escrito(self, donde, mas=0):
        parte, desde = self.sitio[donde]
        return f"{parte}{desde + mas}"

    def trozos(self):
        """Los que se ejecutan con algún pedido, y de qué parte del programa salen."""
        suyas, juntos = de_que_dependen(), []
        for d in sorted(self.mide):
            con = [pedido for pedido, camino in zip(PEDIDOS, self.caminos) if d in camino]
            if not con:
                continue  # relleno
            cosa = suyas.get(self.linea[d])
            # Lo que se ha adelantado se hace ya con todos, dependa de lo que dependa en el programa.
            zona = cosa if cosa and all(pedido[cosa] for pedido in con) else "todos"
            if juntos and juntos[-1][0] == zona and juntos[-1][2] == d:
                juntos[-1][2] += self.mide[d]
            else:
                juntos.append([zona, d, d + self.mide[d]])
        return " ".join(f"{zona}:{self.escrito(de)}+{a - de}" for zona, de, a in juntos)

    def saltos(self):
        """Detrás de qué byte, cuándo se da y adónde lleva."""
        dichos = []
        for d in sorted(self.salta):
            casos = []
            for pedido, camino in zip(PEDIDOS, self.caminos):
                if d in camino:
                    sigue = camino[camino.index(d) + 1] if d != camino[-1] else None
                    casos.append((pedido, sigue))
            lejos = {sigue for _, sigue in casos if sigue != d + self.mide[d]}
            if not lejos:
                continue
            (adonde,) = lejos
            cuando = self.cuando([(pedido, sigue == adonde) for pedido, sigue in casos])
            fin = "fin" if adonde is None else self.escrito(adonde)
            dichos.append(f"{self.escrito(d, self.mide[d])}:{cuando}>{fin}")
        return " ".join(dichos)

    @staticmethod
    def cuando(casos):
        if all(se_da for _, se_da in casos):
            return "siempre"
        return next(f"{'' if vale else 'no-'}{cosa}" for cosa in COSAS for vale in (True, False)
                    if all((pedido[cosa] == vale) == se_da for pedido, se_da in casos))

    def cuentas(self):
        """Con cada pedido, saltos dados y líneas tocadas."""
        dichas = []
        for camino in self.caminos:
            dados = sum(b != a + self.mide[a] for a, b in itertools.pairwise(camino))
            lineas = {(parte, byte // LINEA) for d in camino for parte, desde in [self.sitio[d]]
                      for byte in (desde, desde + self.mide[d] - 1)}
            dichas.append(f"{dados}/{len(lineas)}")
        return " ".join(dichas)


if __name__ == "__main__":
    orden("g++", "-std=c++23", "-O2", "-Wall", "-Wextra", "-no-pie", "-fno-pie", "-c", "tienda.cpp")
    for perfil in [None, *itertools.product(map(int, sys.argv[1:]), repeat=3)]:
        compila(perfil)
        funcion = Funcion()
        print(" ".join(map(str, perfil)) if perfil else "sin perfil")
        for renglon in funcion.trozos(), funcion.saltos(), funcion.cuentas():
            print(f"  {renglon}")
