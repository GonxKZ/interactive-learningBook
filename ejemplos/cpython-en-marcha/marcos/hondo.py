import sys

sys.setrecursionlimit(1_000_000)

def bajar(n):
    return 0 if n == 0 else 1 + bajar(n - 1)

class Caja:
    def __init__(self, dentro):
        self.dentro = dentro

    def __len__(self):
        return 0 if self.dentro is None else len(self.dentro)

print("de Python a Python:", bajar(200_000))

caja = Caja(None)
for i in range(200_000):
    caja = Caja(caja)
try:
    print("pasando por C:", len(caja))
except RecursionError as error:
    print("pasando por C:", error)
