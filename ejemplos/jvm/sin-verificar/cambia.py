"""Hace que `mira` llame a hashCode sobre el número: donde ponía aload_1 (2b), pone iload_0 (1a)."""
import os

datos = open("Cambiazo.class", "rb").read()
antes, despues = b"\x2b\xb6", b"\x1a\xb6"       # b6 es invokevirtual
assert datos.count(antes) == 1
os.makedirs("mal", exist_ok=True)
open("mal/Cambiazo.class", "wb").write(datos.replace(antes, despues))
