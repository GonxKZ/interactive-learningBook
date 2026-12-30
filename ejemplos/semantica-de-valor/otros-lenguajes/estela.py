# region: copiar
real = [10.0, 9.5, 8.1]
prueba = real
prueba[2] = 99.0
print("real", real[2], "prueba", prueba[2], "¿son el mismo?", prueba is real)

otra = real.copy()
otra[2] = 0.0
print("real", real[2], "otra", otra[2], "¿son el mismo?", otra is real)
# endregion
