from ctypes import CDLL, byref, c_int

biblioteca = CDLL('./librecuerda.so')

def prepara():
    casilla = c_int(7)
    biblioteca.guarda(byref(casilla))
    print('dentro, ¿es un 7?', biblioteca.lee() == 7)

prepara()
otras = [c_int(9) for _ in range(100)]
print('fuera, ¿es un 7?', biblioteca.lee() == 7)
