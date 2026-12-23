def hacer_caja():
    print("se hace una caja")
    return []

print("antes del def")

def anotar(x, caja=hacer_caja()):
    caja.append(x)
    return caja

print("después del def")
anotar(0)
print("guardado en la función:", anotar.__defaults__)
anotar(3)
print("guardado en la función:", anotar.__defaults__)
