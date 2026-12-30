creados = 0


def nodo(huecos):
    global creados
    creados += 1
    return tuple(huecos)


def construye(elementos):
    """Agrupa de 32 en 32 hasta que queda un solo nodo, la raíz."""
    capa, niveles = list(elementos), 0
    while niveles == 0 or len(capa) > 1:
        capa = [nodo(capa[i:i + 32]) for i in range(0, len(capa), 32)]
        niveles += 1
    return capa[0], niveles


# region: usa
def ramas(posicion, niveles):
    return [posicion >> 5 * n & 31 for n in reversed(range(niveles))]


def lee(nodo, ramas):
    for rama in ramas:
        nodo = nodo[rama]
    return nodo


def cambia(viejo, ramas, valor):
    if not ramas:
        return valor
    rama, *resto = ramas
    hijo = viejo[rama] if rama < len(viejo) else ()
    return nodo((*viejo[:rama], cambia(hijo, resto, valor), *viejo[rama + 1:]))
# endregion


vieja, niveles = construye(range(100_000))
print(f"{creados} nodos en {niveles} niveles")

camino = ramas(70_000, niveles)
print("el 70000 está bajando por", *camino, "y vale", lee(vieja, camino))

creados = 0
nueva = cambia(vieja, camino, "otro")
print("cambiarlo crea", creados, "nodos")
print("ahora vale", lee(nueva, camino), "y en la versión vieja,", lee(vieja, camino))

creados = 0
cambia(vieja, ramas(100_000, niveles), "uno más")
print("añadir uno por detrás crea", creados)
