import dis

PASO = 2

class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v

def mover(caja):
    for p in caja:
        p.x = p.x + p.v * PASO

mover([Particula(i, 3) for i in range(100)])
for orden in dis.get_instructions(mover, adaptive=True):
    if orden.opname != orden.baseopname:
        print(f"{orden.baseopname:14}", orden.opname)
