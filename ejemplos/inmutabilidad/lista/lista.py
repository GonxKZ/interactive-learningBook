# region: delante
# Una lista es None o un par: el primer elemento y el resto.
vieja = (1, (2, (3, None)))
nueva = (0, vieja)

print("vieja:", vieja)
print("nueva:", nueva)
print("el resto de la nueva es la vieja:", nueva[1] is vieja)
# endregion

# region: detras
def al_final(lista, x):
    if lista is None:
        return (x, None)
    return (lista[0], al_final(lista[1], x))

larga = al_final(vieja, 4)
print("larga:", larga)
print("comparten algún nodo:", larga is vieja or larga[1] is vieja[1] or larga[1][1] is vieja[1][1])
# endregion
