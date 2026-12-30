# region: sin-arrancar
def media():
    suma, cuantos, resultado = 0, 0, None
    while True:
        x = yield resultado
        suma, cuantos = suma + x, cuantos + 1
        resultado = suma / cuantos

m = media()
try:
    m.send(10)
except TypeError as error:
    print("sin haberla arrancado:", error)
# endregion

# region: para-al-cerrarla
def terca():
    try:
        yield
    finally:
        yield

t = terca()
next(t)
try:
    t.close()
except RuntimeError as error:
    print("se para mientras la cierran:", error)
# endregion

# region: olvidada
def lector():
    print("  abro")
    try:
        yield
    finally:
        print("  cierro")

r = lector()
next(r)
r = None
print("ya no la tiene nadie")
# endregion
