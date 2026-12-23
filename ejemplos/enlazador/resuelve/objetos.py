import subprocess


def objetos(archivo):
    """De cada objeto de un .o o de un .a, los nombres que define y los que le faltan."""
    orden = ["nm", "-A", archivo]
    texto = subprocess.run(orden, capture_output=True, text=True, check=True).stdout
    tabla = {}
    for linea in texto.splitlines():
        objeto, _, resto = linea.rpartition(":")
        letra, nombre = resto.split()[-2:]
        define, falta = tabla.setdefault(objeto, (set(), set()))
        if letra in "TDBRW":
            define.add(nombre)
        elif letra == "U":
            falta.add(nombre)
    return tabla
