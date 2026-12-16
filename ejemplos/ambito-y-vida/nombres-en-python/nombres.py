def contar():
    for i in range(3):
        doble = i * 2
    return i, doble      # el bucle ha terminado; sus nombres, no

print(contar())

a = [1, 2, 3]
b = a
del a                    # borra el nombre, no la lista
print(b)

try:
    print(a)
except NameError as error:
    print("NameError:", error)
