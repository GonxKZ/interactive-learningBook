miradas = 0

def es_grande(n):
    global miradas
    miradas += 1
    return n > 10

numeros = [3, 50, 8, 70, 1, 2]
print(any([es_grande(n) for n in numeros]), "después de mirar", miradas)
miradas = 0
print(any(es_grande(n) for n in numeros), "después de mirar", miradas)
