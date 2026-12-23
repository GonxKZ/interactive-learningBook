def caja_vacia():
    return []

a, b = caja_vacia(), caja_vacia()
a.append(3)
print("b tiene", len(b))

caja = caja_vacia()
a, b = caja, caja
a.append(3)
print("b tiene", len(b))
