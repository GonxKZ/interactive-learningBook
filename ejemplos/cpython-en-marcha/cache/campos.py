import dis

class Particula:
    def __init__(self):
        self.x = 0.5
        self.v = 3

def mover(p, dt):
    return p.x + p.v * dt

todas = [Particula() for i in range(40)]
for p in todas:
    mover(p, 0.1)

for orden in dis.get_instructions(mover, adaptive=True):
    if "ATTR" in orden.opname:
        cache = {campo: int.from_bytes(datos, "little")
                 for campo, tamaño, datos in orden.cache_info}
        print(orden.opname, orden.argrepr)
        print("   versión de la clase:", cache["version"] > 0,
              " sitio:", cache["keys_version"])
