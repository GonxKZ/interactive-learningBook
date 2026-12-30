from sys import getsizeof

print("una tupla con dos huecos:", getsizeof(("3B", 7)), "bytes")
print("con tres:", getsizeof(("3B", 7, 22)), "bytes")

print("una lista vacía:", getsizeof([]), "bytes")
notas = [7, 4, 9, 5, 8]
print("con cinco notas:", getsizeof(notas), "bytes")
notas.append(6)
print("con seis:", getsizeof(notas), "bytes")
notas.append(3)
print("con siete:", getsizeof(notas), "bytes")

# region: enlazada
enlazada = None
for nota in reversed([7, 4, 9, 5, 8]):
    enlazada = (nota, enlazada)

ocupa = 0
while enlazada is not None:
    ocupa += getsizeof(enlazada)
    enlazada = enlazada[1]
print("cinco notas en una lista enlazada:", ocupa, "bytes")
# endregion
