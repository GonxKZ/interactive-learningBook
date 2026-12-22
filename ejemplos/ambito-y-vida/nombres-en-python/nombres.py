def contar():
    for i in range(3):
        doble = i * 2
    return i, doble      # i y doble siguen existiendo fuera del bucle

print(contar())

a = [1, 2, 3]
b = a
del a                    # solo se borra el nombre a
print(b)

try:
    print(a)
except NameError as error:
    print("NameError:", error)
