from actores import Sistema

sistema = Sistema()

# region: contador
def contador():
    cuenta = 0
    while True:
        match (yield):
            case ("suma", n):
                cuenta = cuenta + n
            case ("cuánto", quien):
                sistema.envia(quien, ("van", cuenta))
# endregion

def pantalla():
    while True:
        mensaje = yield
        print("pantalla recibe", mensaje)

sistema.crea("pantalla", pantalla())
sistema.crea("contador", contador())
sistema.envia("contador", ("suma", 3))
sistema.envia("contador", ("suma", 4))
sistema.envia("contador", ("cuánto", "pantalla"))
sistema.envia("contador", ("suma", 5))
sistema.envia("contador", ("cuánto", "pantalla"))
print("en el buzón del contador:", len(sistema.buzones["contador"]))
sistema.marcha()
