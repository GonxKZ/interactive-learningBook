from actores import Sistema

sistema = Sistema()

def almacen():
    guardado = None
    while True:
        match (yield):
            case ("guarda", lista):
                guardado = lista
            case ("enseña",):
                print("el almacén tiene", guardado)

velocidades = [3, -1, 4]
sistema.crea("almacén", almacen())
sistema.envia("almacén", ("guarda", velocidades))
velocidades.append(1000)
sistema.envia("almacén", ("enseña",))
sistema.marcha()
print("quien la envió tiene", velocidades)
