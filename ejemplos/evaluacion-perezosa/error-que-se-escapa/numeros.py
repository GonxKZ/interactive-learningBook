def numeros(textos):
    try:
        return (int(texto) for texto in textos)
    except ValueError:
        return []

print(list(numeros(["3", "cuatro"])))
