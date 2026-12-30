import dis, operator

def area(base, altura):
    return base * altura / 2

OPERACION = {"*": operator.mul, "/": operator.truediv}

# region: bucle
def ejecutar(funcion, *argumentos):
    locales = dict(zip(funcion.__code__.co_varnames, argumentos))
    pila = []
    for orden in dis.get_instructions(funcion):
        match orden.opname:
            case "RESUME":
                pass
            case "LOAD_FAST_BORROW_LOAD_FAST_BORROW":
                pila += [locales[nombre] for nombre in orden.argval]
            case "LOAD_SMALL_INT":
                pila.append(orden.arg)
            case "BINARY_OP":
                derecha, izquierda = pila.pop(), pila.pop()
                operar = OPERACION[orden.argrepr]
                pila.append(operar(izquierda, derecha))
            case "RETURN_VALUE":
                return pila.pop()
        print(f"{orden.opname[:16]:16}", orden.argrepr or "-", pila)
# endregion

print("da", ejecutar(area, 6, 7), "y Python", area(6, 7))
