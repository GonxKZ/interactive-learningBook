funciones = []
for i in range(3):
    funciones.append(lambda: i)
print([f() for f in funciones])
