"""Vuelve a calcular las expresiones con la aritmética de Python."""
import re
import sys

# region: fuera
bien = mal = 0
for linea in sys.stdin:
    *numeros, texto = linea.strip().split(";")
    x, y, z, vale = map(float.fromhex, numeros)
    texto = re.sub(r"\d+", r"\g<0>.0", texto)  # que no use enteros
    aqui = eval(texto, {"x": x, "y": y, "z": z})
    if aqui.hex() == vale.hex():
        bien += 1
    else:
        mal += 1
# endregion
print(f"Python está de acuerdo en {bien} y no en {mal}")
