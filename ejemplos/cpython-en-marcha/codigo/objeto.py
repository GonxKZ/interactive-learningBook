def fabricar(paso):
    def avanzar(x):
        return x + paso * 1000
    return avanzar

codigo = fabricar(1).__code__
print("nombre:     ", codigo.co_name)
print("locales:    ", codigo.co_varnames)
print("de fuera:   ", codigo.co_freevars)
print("constantes: ", codigo.co_consts)
print("pila:       ", codigo.co_stacksize)
print("bytes:      ", len(codigo.co_code))
