import gc


class Disco:
    def __init__(self):
        self.canciones = []

    def __del__(self):
        print("se va el disco")


class Cancion:
    def __init__(self, disco):
        self.disco = disco
        disco.canciones.append(self)


gc.disable()  # para llamarlo a mano
disco = Disco()
cancion = Cancion(disco)
del disco, cancion
print("sin variables")
gc.collect()
print("ha pasado el recolector")
