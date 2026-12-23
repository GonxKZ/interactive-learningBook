for clave in 5, "azul", (0, 3), [0, 3], (0, [3]):
    try:
        print({clave: "vale"})
    except TypeError as error:
        print(clave, "no:", error)
