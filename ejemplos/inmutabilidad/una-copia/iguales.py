notas = [7, 4, 9, 5, 8]
una = ("3B", notas)
otra = ("3B", [7, 4, 9, 5, 8])

print("iguales:", una == otra)
notas.append(6)
print("iguales:", una == otra)
