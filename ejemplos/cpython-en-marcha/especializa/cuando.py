import dis

def suma(a, b):
    return a + b

def instruccion():
    ordenes = dis.get_instructions(suma, adaptive=True)
    return next(o.opname for o in ordenes if "BINARY" in o.opname)

for vez in 1, 2, 3:
    suma(2, 3)
    print("tras", vez, "con enteros:", instruccion())

veces = 0
while instruccion() == "BINARY_OP_ADD_INT":
    suma(2.5, 0.5)
    veces += 1
print("tras", veces, "con decimales:", instruccion())
