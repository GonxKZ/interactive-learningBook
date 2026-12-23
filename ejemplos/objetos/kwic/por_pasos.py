"""El índice de Parnas dividido en pasos. Todos saben cómo están guardadas las líneas."""

# region: pasos
def entrada(titulos):
    texto, principios = "", []
    for titulo in titulos:
        principios.append(len(texto))
        texto += titulo + "$"
    return texto, principios

def giros(texto, principios):
    lista = []
    for linea, principio in enumerate(principios):
        lista.append((linea, principio))
        fin = texto.index("$", principio)
        lista += [(linea, i + 1) for i in range(principio, fin) if texto[i] == " "]
    return lista

def leido(texto, principios, linea, desde):
    principio = principios[linea]
    fin = texto.index("$", principio)
    return (texto[desde:fin] + " " + texto[principio:desde]).strip()

def ordena(texto, principios, lista):
    return sorted(lista, key=lambda giro: leido(texto, principios, *giro))

def salida(texto, principios, lista):
    for giro in lista:
        print(leido(texto, principios, *giro))
# endregion

guardado = entrada(["contar es difícil", "sumar es contar"])
salida(*guardado, ordena(*guardado, giros(*guardado)))
