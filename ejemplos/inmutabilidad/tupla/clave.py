puntos = {}
puntos[("Ada", 3)] = 10
print(puntos[("Ada", 3)])

try:
    puntos[("Ada", [3])] = 10
except TypeError as error:
    print("TypeError:", error)
