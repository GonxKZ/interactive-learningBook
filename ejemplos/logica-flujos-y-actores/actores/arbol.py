from actores import Sistema

sistema = Sistema()

def trabajador():
    while True:
        raise RuntimeError((yield))

# region: supervisor
def supervisor(yo, modo, tope, hijos):
    def crea(nombre):
        print("  se crea", nombre)
        sistema.crea(nombre, hijos[nombre](), vigilante=yo)

    for hijo in hijos:
        crea(hijo)
    muertes = 0
    while True:
        _, muerto = yield
        muertes += 1
        if muertes > tope:
            raise RuntimeError(f"ya van {muertes} muertes")
        if modo == "todos":
            sistema.para_a_los_de(yo)
            for hijo in hijos:
                crea(hijo)
        else:
            crea(muerto)
# endregion

# region: arbol
def salas():
    return supervisor("salas", "solo el muerto", 2, {"sala 1": trabajador, "sala 2": trabajador})

def conexion():
    return supervisor("conexión", "todos", 2, {"lector": trabajador, "escritor": trabajador})

def servidor():
    return supervisor("servidor", "solo el muerto", 2, {"salas": salas, "conexión": conexion})
# endregion

print("arranca")
sistema.crea("servidor", servidor())
for fallo in ("sala 2", "lector", "sala 1", "sala 1"):
    print("falla", fallo)
    sistema.envia(fallo, "un error")
    sistema.marcha()
