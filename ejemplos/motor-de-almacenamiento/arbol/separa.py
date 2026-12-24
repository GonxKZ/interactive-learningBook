"""Lo que tiene que decir un nodo para mandarte a la hoja buena."""

import random


# region: separa
def separador(izquierda, derecha):
    """El trozo más corto de `derecha` que va detrás de `izquierda`."""
    for largo in range(1, len(derecha) + 1):
        if derecha[:largo] > izquierda:
            return derecha[:largo]
# endregion


print(separador("binario", "compilador"), separador("compilador", "computador"),
      separador("ordenación", "ordenador"))

azar = random.Random(3)
SILABAS = "ma ri car los pe dro ju lia san te re sa an to nio be lu cas".split()
correos = sorted({"".join(azar.choices(SILABAS, k=azar.randint(3, 6)))
                  + f"{azar.randrange(1000)}@ejemplo.es"
                  for _ in range(1_000_000)})
HOJA = 100
print("en el nodo va        bytes   caben    hojas a la vista de dos nodos")
for titulo, cual in (
        ("la clave entera", lambda i: correos[i]),
        ("lo justo", lambda i: separador(correos[i - 1], correos[i]))):
    guias = [cual(i) for i in range(HOJA, len(correos), HOJA)]
    media = sum(map(len, guias)) / len(guias)
    caben = int(4096 / (media + 4 + 2))     # el hijo y la ranura
    print(f"{titulo:18}{media:8.1f}{caben:8}{caben * caben:12}")
