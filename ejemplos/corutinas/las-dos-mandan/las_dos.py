# region: palabras
def palabras(texto):
    palabra = ""
    for letra in texto:
        if letra == " ":
            yield palabra
            palabra = ""
        else:
            palabra += letra
    yield palabra
# endregion

# region: lee
def lee(texto):
    entrada = palabras(texto)
    for nombre in entrada:
        cuantos = int(next(entrada))
        print(cuantos, "de", nombre)

lee("huevos 12 leche 3 pan 2")
# endregion
