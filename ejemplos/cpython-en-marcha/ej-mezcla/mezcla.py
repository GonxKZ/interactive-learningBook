import dis

def suma(a, b):
    return a + b

def instruccion():
    ordenes = dis.get_instructions(suma, adaptive=True)
    return next(o.opname for o in ordenes if "BINARY" in o.opname)

# region: mezcla
antes = instruccion()
for vez in range(1, 1001):
    if vez % 2:
        suma(2, 3)
    else:
        suma(2.5, 0.5)
    ahora = instruccion()
    if ahora != antes:
        print("llamada", vez, ahora)
        antes = ahora
# endregion
