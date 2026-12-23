def lineas(nombre):
    with open(nombre) as archivo:
        return (linea.strip() for linea in archivo)

print(list(lineas("notas.txt")))
