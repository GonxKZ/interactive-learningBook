"""
Lee el árbol sintáctico de Clang y se queda con lo que sale del archivo del autor.

    arbol.py <archivo> <salida.json> [--con-texto] -- clang [opciones] <archivo>

Clang escribe el árbol de todo lo que incluye el archivo: con <iostream> son 500 MB de JSON. Por eso se lee
según sale, declaración a declaración, y solo se analizan las del archivo. De cada nodo se guarda su clase,
el nombre de su símbolo y los bytes del archivo que ocupa. Con «--con-texto» se añade el árbol tal como lo
escribe «-ast-dump», que es el que se enseña: los dos listados salen del mismo recorrido, y si no traen las
mismas declaraciones la orden falla.
"""

import json
import re
import subprocess
import sys

BLOQUE = 1 << 20
ARCHIVO = b'"file": '
FUNCIONES = {"FunctionDecl", "CXXMethodDecl", "CXXConstructorDecl", "CXXDestructorDecl", "CXXConversionDecl"}
INCLUIDO = re.compile(rb'"includedFrom": \{\s*$')


def partes(canal, separador):
    """
    Lo que hay entre separador y separador, leído por bloques. Una sola parte puede ocupar cientos de megas
    (todo «namespace std»): por eso los bloques se guardan sueltos y solo se unen cuando la parte acaba.
    """
    sueltos, cola = [], b""
    while bloque := canal.read(BLOQUE):
        primera, *demas = (cola + bloque).split(separador)
        ultima = primera
        if demas:
            yield b"".join([*sueltos, primera])
            *enteras, ultima = demas
            yield from enteras
            sueltos = []
        # El separador puede quedar partido entre dos bloques.
        corte = max(0, len(ultima) - len(separador) + 1)
        sueltos.append(ultima[:corte])
        cola = ultima[corte:]
    yield b"".join([*sueltos, cola])


def declaraciones(canal):
    """Cada hijo directo de la raíz, como JSON. Clang los escribe con cuatro espacios de margen."""
    todas = partes(canal, b"\n    },\n    {\n")
    _, _, primera = next(todas).partition(b'\n  "inner": [\n    {\n')
    anterior = primera
    for siguiente in todas:
        yield b"{" + anterior + b"}"
        anterior = siguiente
    ultima, cierre, _ = anterior.rpartition(b"\n    }\n  ]\n}")
    if cierre:
        yield b"{" + ultima + b"}"


class Lector:
    """Clang solo escribe el nombre del archivo cuando cambia, así que hay que recordar el último."""

    def __init__(self, archivo):
        self.archivo = archivo
        self.ultimo = None
        # De cada tipo y de cada espacio de nombres, su nombre completo; y los que hay abiertos.
        self.completos = {}
        self.abiertos = []

    def lugar(self, dato):
        """(byte, longitud) si el sitio está en el archivo del autor; None si no."""
        if not dato or "offset" not in dato:
            return None
        self.ultimo = dato.get("file", self.ultimo)
        return (dato["offset"], dato["tokLen"]) if self.ultimo == self.archivo else None

    def extremo(self, dato):
        """Dónde se escribió y dónde se expandió. Fuera de una macro, los dos sitios son el mismo."""
        if "expansionLoc" not in dato:
            sitio = self.lugar(dato)
            return {"escrito": sitio, "expandido": sitio, "macro": False, "argumento": False}
        escrito = self.lugar(dato.get("spellingLoc", {}))
        expandido = self.lugar(dato["expansionLoc"])
        argumento = dato["expansionLoc"].get("isMacroArgExpansion", False)
        return {"escrito": escrito, "expandido": expandido, "macro": True, "argumento": argumento}

    def nodo(self, dato):
        # El orden de estas lecturas es el orden en que Clang escribe los sitios.
        propio = self.extremo(dato.get("loc", {}))
        rango = dato.get("range", {})
        inicio, final = self.extremo(rango.get("begin", {})), self.extremo(rango.get("end", {}))
        clase = dato.get("kind", "")
        simbolo = dato.get("mangledName", dato.get("name", ""))
        contiene = clase == "NamespaceDecl" or clase.endswith(("RecordDecl", "SpecializationDecl"))
        if contiene:
            simbolo = self.abrir(dato, simbolo)
        hijos = [self.nodo(hijo) for hijo in dato.get("inner", [])]
        if contiene:
            self.abiertos.pop()
        return {
            "clase": clase,
            "simbolo": simbolo,
            "nombra": self.nombra(dato),
            "lugar": propio["expandido"] and propio["expandido"][0],
            "tramo": self.tramo(inicio, final),
            "hijos": hijos,
        }

    def abrir(self, dato, nombre):
        """Entra en un tipo o en un espacio de nombres. Contesta su nombre, como lo escribe Clang en la disposición."""
        if dato["kind"] == "NamespaceDecl" and not nombre:
            nombre = "(anonymous namespace)"
        # Lo que hay en un espacio «inline» se llama como si estuviera fuera.
        dentro = [] if dato.get("isInline") else [nombre]
        # «struct Clase::Datos {…}», escrito fuera de «Clase», no está dentro de ella en el árbol.
        dueno = self.completos.get(dato.get("parentDeclContextId"))
        camino = [*(self.abiertos[-1] if self.abiertos else []), *dentro] if dueno is None else [*dueno, *dentro]
        self.completos[dato.get("id")] = camino
        self.abiertos.append(camino)
        if not dentro:
            return ""
        return nombre if dueno is None else "::".join(camino)

    @staticmethod
    def nombra(dato):
        """Qué es este nodo cuando solo nombra algo: «funcion», «estatica» o nada en especial."""
        if dato.get("referencedDecl", {}).get("kind") in FUNCIONES:
            return "funcion"
        if dato.get("type", {}).get("qualType") == "<bound member function type>":
            return "funcion"
        return "estatica" if dato.get("kind") == "VarDecl" and dato.get("storageClass") == "static" else None

    @staticmethod
    def tramo(inicio, final):
        """
        {desde, hasta, macro}, en bytes y sin incluir el final. «macro» dice que el tramo acaba en el nombre de
        una macro: quien tenga el código delante sabe si detrás van sus argumentos.
        """
        # El argumento de una macro se escribió en el archivo: ese es su sitio, y no el de la macro.
        clave = "escrito" if inicio["argumento"] and final["argumento"] else "expandido"
        desde, hasta = inicio[clave], final[clave]
        if desde is None or hasta is None or hasta[0] + hasta[1] <= desde[0]:
            return None
        return {"desde": desde[0], "hasta": hasta[0] + hasta[1], "macro": clave == "expandido" and final["macro"]}

    def saltar(self, texto):
        """Deja pasar una declaración ajena sin analizarla, pero recuerda en qué archivo acaba."""
        lugar = texto.rfind(ARCHIVO)
        while lugar != -1:
            if not INCLUIDO.search(texto, max(0, lugar - 80), lugar):
                self.ultimo = json.JSONDecoder().raw_decode(texto[lugar + len(ARCHIVO) :].decode())[0]
                return
            lugar = texto.rfind(ARCHIVO, 0, lugar)


def propias(canal, archivo):
    """{posición entre las declaraciones: nodo} de las que están en el archivo del autor."""
    lector = Lector(archivo)
    escrito = ARCHIVO + json.dumps(archivo).encode()
    elegidas = {}
    for posicion, texto in enumerate(declaraciones(canal)):
        if lector.ultimo != archivo and escrito not in texto:
            lector.saltar(texto)
            continue
        nodo = lector.nodo(json.loads(texto))
        if nodo["tramo"] is not None:
            elegidas[posicion] = nodo
    return elegidas


def textos(canal, posiciones):
    """{posición: líneas} del árbol escrito, sin la rama que las une a la raíz."""
    elegidos = {}
    posicion = -1
    for parte in partes(canal, b"\n|-"):
        # La última declaración cuelga de «`-» y va pegada a la penúltima.
        for texto in parte.split(b"\n`-"):
            if posicion in posiciones:
                primera, *demas = texto.decode().rstrip("\n").split("\n")
                elegidos[posicion] = [primera, *(linea[2:] for linea in demas)]
            posicion += 1
    return elegidos


def pedir(orden, formato, leer):
    completa = [*orden[:-1], "-fsyntax-only", "-Xclang", formato, orden[-1]]
    with subprocess.Popen(completa, stdout=subprocess.PIPE) as proceso:
        leido = leer(proceso.stdout)
    if proceso.returncode != 0:
        sys.exit(1)
    return leido


def principal(argumentos):
    corte = argumentos.index("--")
    (archivo, salida, *modo), orden = argumentos[:corte], argumentos[corte + 1 :]
    nodos = pedir(orden, "-ast-dump=json", lambda canal: propias(canal, archivo))
    elegidas = [{"nodo": nodo} for nodo in nodos.values()]
    if "--con-texto" in modo:
        escritos = pedir(orden, "-ast-dump", lambda canal: textos(canal, nodos.keys()))
        for posicion, declaracion in zip(nodos, elegidas):
            lineas = escritos.get(posicion, [""])
            clase = declaracion["nodo"]["clase"]
            if lineas[0].split(" ")[0] != clase:
                sys.exit(f"los dos árboles de Clang no coinciden: «{lineas[0]}» no es {clase}")
            declaracion["texto"] = lineas
    with open(salida, "w", encoding="utf-8") as destino:
        json.dump(elegidas, destino, ensure_ascii=False)


if __name__ == "__main__":
    principal(sys.argv[1:])
