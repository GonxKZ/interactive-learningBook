"""Las líneas, cada una en su lista de palabras. Fuera de aquí nadie lo sabe."""

lineas = []

def guarda(titulo):
    lineas.append(titulo.split(" "))

def cuantas():
    return len(lineas)

def palabras(linea):
    return len(lineas[linea])

def palabra(linea, cual):
    return lineas[linea][cual]
