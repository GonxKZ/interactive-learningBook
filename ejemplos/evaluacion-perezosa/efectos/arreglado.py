def lineas(nombre):
    with open(nombre) as archivo:
        for linea in archivo:
            yield linea.strip()

print(list(lineas("notas.txt")))
