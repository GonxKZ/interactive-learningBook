# region: apunta
def cuenta(nombre):
    archivo = open(nombre)
    return int(archivo.read())


fallos = []
try:
    for abiertos in range(1000):
        try:
            cuenta("saludo.txt")
        except ValueError as error:
            fallos.append(error)
    # endregion
    print("abiertos los 1000")
except OSError as error:
    print(f"abiertos {abiertos}, y el siguiente falla: {error}")

# region: camino
primero = fallos[0]
marco = primero.__traceback__.tb_next.tb_frame
print("la excepción:", primero)
print("la función que falló:", marco.f_code.co_name)
print("sus variables:", list(marco.f_locals))
print("¿cerrado?", marco.f_locals["archivo"].closed)
# endregion
