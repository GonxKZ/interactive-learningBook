import re

documentos = [
    "el disco escribe en orden",
    "la memoria guarda en orden lo que llega",
    "el disco lee un bloque entero",
    "la memoria se borra al apagar",
]


def palabras(texto):
    return sorted(set(re.findall(r"\w+", texto)))


indice = {}
for numero, texto in enumerate(documentos, start=1):
    for palabra in palabras(texto):
        indice.setdefault(palabra, []).append(numero)

for palabra in ["disco", "en", "memoria", "orden"]:
    print(f"{palabra:8}", indice[palabra])
print("disco y orden:", set(indice["disco"]) & set(indice["orden"]))

nuevo = "el registro guarda en el disco cada bloque que llega"
print("un documento más toca", len(palabras(nuevo)), "listas")
