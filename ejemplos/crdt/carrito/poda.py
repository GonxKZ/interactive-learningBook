"""Lo que se deja de saber al quitarle casillas a un reloj vectorial."""

from random import Random

from dynamo import incluye, junta


# region: poda
def poda(reloj, cuando, tope):
    """Quita la casilla que lleve más tiempo sin cambiar."""
    while tope and len(reloj) > tope:
        del reloj[min(reloj, key=cuando.get)]
    return reloj
# endregion


def versiones(tope, azar, nodos=16, cuantas=60):
    """Cada nodo parte de su última versión y a veces de la de otro.
    En `vistas` van todas las que hay detrás, para saber la verdad."""
    ultima = [({}, {}, set())] * nodos
    todas = []
    for n in range(cuantas):
        nodo = azar.randrange(nodos)
        de = [ultima[nodo], ultima[azar.randrange(nodos)]]
        reloj = junta([reloj for reloj, _, _ in de])
        cuando = junta([cuando for _, cuando, _ in de]) | {nodo: n}
        reloj[nodo] = reloj.get(nodo, 0) + 1
        vistas = {n}.union(*(vistas for _, _, vistas in de))
        ultima[nodo] = poda(reloj, cuando, tope), cuando, vistas
        todas.append((ultima[nodo][0], vistas))
    return todas


def cuenta(tope):
    azar = Random(2007)
    seguidas = concurrentes = de_mas = perdidas = 0
    for _ in range(60):
        todas = versiones(tope, azar)
        for i, (viejo, antes) in enumerate(todas):
            for nuevo, despues in todas[i + 1:]:
                if antes <= despues:
                    seguidas += 1
                    de_mas += not incluye(nuevo, viejo)
                else:
                    concurrentes += 1
                    perdidas += (incluye(nuevo, viejo)
                                 or incluye(viejo, nuevo))
    return 100 * de_mas / seguidas, 100 * perdidas / concurrentes


print("casillas   una detrás de otra,    a la vez, y cree")
print("           y no lo sabe           que una va detrás")
for tope in None, 10, 5, 3:
    de_mas, perdidas = cuenta(tope)
    print(f"{tope or 'todas':>8}{de_mas:14.1f} %{perdidas:22.1f} %")
