"""Una escritura a medias y dos lecturas seguidas, en todos los órdenes
en que los mensajes pueden llegar. Cada lectura ocurre de una vez."""

from itertools import combinations, permutations

VIEJO, NUEVO = (1, "carrito con un libro"), (2, "carrito con dos")


# region: lee
def lee(copias, contestan, repara):
    """Se queda con la marca más alta de las dos primeras respuestas."""
    mejor = max(copias[quien] for quien in contestan)
    if repara:                      # antes de contestar, la reparte
        for quien in contestan:
            copias[quien] = max(copias[quien], mejor)
    return mejor
# endregion


# region: historias
def historias(repara):
    """La escritura llega a A, B y C cuando quiera, y en medio se lee."""
    pasos = ["en A", "en B", "en C", "lee Ana", "lee Bea"]
    for orden in permutations(pasos):
        if orden.index("lee Bea") < orden.index("lee Ana"):
            continue                # Bea empieza cuando Ana ha terminado
        for unas in combinations("ABC", 2):
            for otras in combinations("ABC", 2):
                copias, visto = dict.fromkeys("ABC", VIEJO), []
                for paso in orden:
                    if paso.startswith("en"):
                        copias[paso[-1]] = max(copias[paso[-1]], NUEVO)
                    else:
                        quienes = otras if visto else unas
                        visto.append(lee(copias, quienes, repara))
                yield visto
# endregion


if __name__ == "__main__":
    for repara in False, True:
        todas = list(historias(repara))
        atras = sum(bea < ana for ana, bea in todas)
        print(f"{'reparando' if repara else 'sin reparar':12}"
              f"{len(todas)} historias, y en {atras} Bea ve algo más"
              " viejo que Ana")
