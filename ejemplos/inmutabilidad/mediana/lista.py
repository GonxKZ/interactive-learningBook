def mediana(notas):
    notas.sort()
    return notas[len(notas) // 2]


alumnos = ("Ana", "Leo", "Eva", "Iris", "Hugo")
notas = [7, 4, 9, 5, 8]

print(dict(zip(alumnos, notas)))
print("la mediana es", mediana(notas))
print(dict(zip(alumnos, notas)))
