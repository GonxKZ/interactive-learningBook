"""Escribe un 6 dentro del objeto del 5. No lo hagas en un programa que te importe."""

import ctypes
import sys

# region forzar
n = 5
m = n
cifra = ctypes.c_uint32.from_address(id(n) + sys.getsizeof(n) - 4)
cifra.value = 6
print(n, m, 2 + 3)
cifra.value = 5
print(n, m, 2 + 3)
# endregion
