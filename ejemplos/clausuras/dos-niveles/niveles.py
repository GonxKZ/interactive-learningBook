def fuera(x):
    def media(y):
        def dentro():
            return x + y
        y = y + 1
        return dentro
    x = x * 10
    return media

# region: respuestas
media = fuera(1)
f, g = media(2), media(5)
print(f(), g())
print("la misma celda para x:", f.__closure__[0] is g.__closure__[0])
print("la misma celda para y:", f.__closure__[1] is g.__closure__[1])
print("media lleva", media.__code__.co_freevars, "y dentro lleva", f.__code__.co_freevars)
# endregion
