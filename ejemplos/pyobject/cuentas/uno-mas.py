import sys

class Particula:
    pass

p = Particula()
print("fuera: ", sys.getrefcount(p))

def dentro():
    q = Particula()
    print("dentro:", sys.getrefcount(q))

dentro()
