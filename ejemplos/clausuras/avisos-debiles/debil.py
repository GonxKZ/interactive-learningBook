import weakref

class Enemigo:
    def __init__(self, nombre):
        self.nombre = nombre

avisos = []

def apunta(f):
    avisos.append(weakref.ref(f))

def ruido():
    for aviso in avisos:
        f = aviso()
        if f is not None:
            f()

orco = Enemigo("orco")
troll = Enemigo("troll")

apunta(lambda: print("  el orco se despierta"))
troll.al_oir = lambda: print("  el troll se despierta")
apunta(troll.al_oir)

print("ruido")
ruido()
