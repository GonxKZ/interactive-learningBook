# region: tres
def invierte(lista): return lista[::-1]
def sin_el_ultimo(lista): return lista[:-1]
def ordena(lista): return sorted(lista)
# endregion

# region: prueba
def cambiado(n): return -n

for funcion in (invierte, sin_el_ultimo, ordena):
    numeros = [3, 1, 4, 1, 5]
    antes = funcion([cambiado(n) for n in numeros])
    despues = [cambiado(n) for n in funcion(numeros)]
    print(f"{funcion.__name__:14} {antes} {despues} {'igual' if antes == despues else 'distinto'}")
# endregion
