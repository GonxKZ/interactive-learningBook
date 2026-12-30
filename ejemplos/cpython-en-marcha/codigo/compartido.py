import dis

def fabricar(paso):
    def avanzar(x):
        return x + paso
    return avanzar

def suma_de(funcion):
    ordenes = dis.get_instructions(funcion, adaptive=True)
    return next(o.opname for o in ordenes if "BINARY" in o.opname)

uno, dos = fabricar(1), fabricar(2)
print("la misma función:", uno is dos)
print("el mismo código: ", uno.__code__ is dos.__code__)
uno(5)
uno(5)
print("uno:", suma_de(uno))
print("dos:", suma_de(dos))
