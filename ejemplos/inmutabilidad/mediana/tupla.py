def mediana(notas):
    notas.sort()
    return notas[len(notas) // 2]


notas = (7, 4, 9, 5, 8)
print("la mediana es", mediana(notas))
