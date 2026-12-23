"""Cuatrocientos títulos inventados, con cien palabras de cuatro letras."""
silabas = ["ca", "lo", "mi", "te", "ru", "so", "pe", "na", "di", "gu"]
palabras = [a + b for a in silabas for b in silabas]
x = 1
for _ in range(400):
    linea = []
    for _ in range(6):
        x = (x * 1103515245 + 12345) % 2**31
        linea.append(palabras[(x >> 16) % 100])
    print(" ".join(linea))
