def lee(nombre):
    archivo = open(nombre)
    return archivo.read(1)


for _ in range(1000):
    lee("saludo.txt")
print("abiertos los 1000")
