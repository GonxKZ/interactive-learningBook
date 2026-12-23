import dis, types

def suma(a, b):
    return a + b

def con(a, b):
    nueva = types.FunctionType(suma.__code__.replace(), {})
    nueva(a, b)
    nueva(a, b)
    ordenes = dis.get_instructions(nueva, adaptive=True)
    return next(o.opname for o in ordenes if "BINARY" in o.opname)

print("2 + 3:      ", con(2, 3))
print("2.5 + 0.5:  ", con(2.5, 0.5))
print("2 + 0.5:    ", con(2, 0.5))
print("'a' + 'b':  ", con("a", "b"))
print("2**40 + 1:  ", con(2**40, 1))
print("[1] + [2]:  ", con([1], [2]))
