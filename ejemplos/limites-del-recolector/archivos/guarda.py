# region: guarda
def lee(nombre):
    archivo = open(nombre)
    archivo.yo = archivo
    return archivo.read(1)
# endregion


abiertos = 0
try:
    for abiertos in range(1000):
        lee("saludo.txt")
    print("abiertos los 1000")
except OSError as e:
    print(f"abiertos {abiertos}, y el siguiente falla: {e}")
