from ctypes import CDLL, c_char_p

textos = CDLL('./libtextos.so')
textos.describe.restype = c_char_p

for casilla in range(1000):
    texto = textos.describe(casilla)
print(texto, 'y quedan', textos.textos_vivos(), 'sin liberar')
