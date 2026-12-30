def suma(a, b):
    return a + b

def instrucciones(f):
    return f.__code__._co_code_adaptive.hex(" ", 2)

print("recién hecha:  ", instrucciones(suma))
suma(2, 3)
suma(2, 3)
print("tras dos sumas:", instrucciones(suma))
