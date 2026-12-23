def anotar(x, caja=None):
    if caja is None:
        caja = []
    caja.append(x)
    return caja

print(anotar(0), anotar(3))
print(anotar(8, [0, 3]))
