def con_pasos(nombre, cosas):
    for cosa in cosas:
        print(nombre, cosa)
        yield cosa

velocidades = [3, -1, 4]
cuadrados = (v * v for v in con_pasos("lee", velocidades))
print("todo preparado")
for c in con_pasos("suma", cuadrados):
    pass
