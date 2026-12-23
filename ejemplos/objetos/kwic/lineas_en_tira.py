"""Las líneas, seguidas en una sola cadena. Fuera de aquí nadie lo sabe."""

texto, principios = "", []

def guarda(titulo):
    global texto
    principios.append(len(texto))
    texto += titulo + "$"

def cuantas():
    return len(principios)

def _trozo(linea):
    return texto[principios[linea]:texto.index("$", principios[linea])]

def palabras(linea):
    return _trozo(linea).count(" ") + 1

def palabra(linea, cual):
    return _trozo(linea).split(" ")[cual]
