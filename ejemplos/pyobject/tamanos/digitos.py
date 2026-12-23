import ctypes, sys

def digitos(n, cuantos):
    trozo = ctypes.c_uint32 * cuantos
    return list(trozo.from_address(id(n) + 24))

n = 5 * 2**30 + 7
print("bits por dígito:", sys.int_info.bits_per_digit)
print("dígitos de 5:   ", digitos(5, 1))
print("dígitos de n:   ", digitos(n, 2))
