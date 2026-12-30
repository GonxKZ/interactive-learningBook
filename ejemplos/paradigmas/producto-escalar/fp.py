# Las tres formas de combinar funciones que usa Backus, y las piezas que combinan.
# region: formas
def compon(f, g):
    return lambda x: f(g(x))

def a_todos(f):
    return lambda lista: [f(x) for x in lista]

def inserta(f):
    def plegar(lista):
        primero, *resto = lista
        return primero if not resto else f([primero, plegar(resto)])
    return plegar
# endregion

# region: piezas
def suma(par):
    return par[0] + par[1]

def por(par):
    return par[0] * par[1]

def traspuesta(filas):
    return [list(columna) for columna in zip(*filas)]
# endregion

# region: producto
producto_escalar = compon(inserta(suma), compon(a_todos(por), traspuesta))
# endregion

vectores = [[1, 2, 3], [6, 5, 4]]
print("los dos vectores ", vectores)
parejas = traspuesta(vectores)
print("traspuesta       ", parejas)
productos = a_todos(por)(parejas)
print("a_todos(por)     ", productos)
print("inserta(suma)    ", inserta(suma)(productos))
print("producto_escalar ", producto_escalar(vectores))
