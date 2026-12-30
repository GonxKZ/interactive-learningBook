"""Los mismos objetos que en la copia, en su sitio y ya marcados. Cada uno ocupa tres celdas."""

MIDE = 3
memoria = ["f", 18, None, "e", 0, None, "d", 3, None, "c", 3, None, "x", 6, None, "b", 6, 3, "a", 15, 9]
raices = {"lista": 18}
marcados = {0, 3, 6, 9, 15, 18}

# region: pasadas
# Primera pasada: a dónde irá cada uno.
destino, libre = {None: None}, 0
for sitio in range(0, len(memoria), MIDE):
    if sitio in marcados:
        destino[sitio] = libre
        libre += MIDE

# Segunda: cambiar las referencias.
for nombre in raices:
    raices[nombre] = destino[raices[nombre]]
for sitio in marcados:
    for campo in range(sitio + 1, sitio + MIDE):
        memoria[campo] = destino[memoria[campo]]

# Tercera: mover, empezando por el que está más abajo.
for sitio in sorted(marcados):
    memoria[destino[sitio] : destino[sitio] + MIDE] = memoria[sitio : sitio + MIDE]
# endregion

for sitio in range(0, libre, MIDE):
    nombre, *campos = memoria[sitio : sitio + MIDE]
    print(f"{sitio}:{nombre}({', '.join('·' if c is None else str(c) for c in campos)})", end="  ")
print("\nlista está en", raices["lista"], "y lo libre empieza en", libre)
