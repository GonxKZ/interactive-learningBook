def cuenta(nombre):
    archivo = open(nombre)
    return int(archivo.read())


fallos = []
for abiertos in range(1000):
    try:
        cuenta("saludo.txt")
    # region: texto
    except ValueError as error:
        fallos.append(str(error))
    # endregion
print("abiertos los 1000")
