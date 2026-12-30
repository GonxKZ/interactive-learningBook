# El mismo lenguaje, hecho por otra persona, en otro lenguaje y sin mirar arroba.arr.
import re
import sys

NUMEROS = {"n": "10", "a": "64"}
print(re.sub("@(.)", lambda letra: NUMEROS[letra[1]], sys.stdin.read()), end="")
