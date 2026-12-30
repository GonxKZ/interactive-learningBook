from actores import Sistema

sistema = Sistema()

def contador():
    cuenta = 0
    while True:
        match (yield):
            case ("suma", n):
                cuenta = cuenta + n
            case ("cuánto", quien):
                sistema.envia(quien, ("van", cuenta))

def pantalla():
    while True:
        mensaje = yield
        print("pantalla recibe", mensaje)

# region: supervisor
def supervisor(hijos):
    for nombre, empieza in hijos.items():
        sistema.crea(nombre, empieza(), vigilante="supervisor")
    while True:
        match (yield):
            case ("ha muerto", nombre):
                print("  el supervisor vuelve a crear", nombre)
                sistema.crea(nombre, hijos[nombre](), vigilante="supervisor")
# endregion

sistema.crea("pantalla", pantalla())
sistema.crea("supervisor", supervisor({"contador": contador}))
# region: mensajes
for n in (3, 4, "cinco", 6):
    sistema.envia("contador", ("suma", n))
    sistema.marcha()
sistema.envia("contador", ("cuánto", "pantalla"))
sistema.marcha()
# endregion
