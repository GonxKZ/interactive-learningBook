"""El mismo orden para todos, sin encargada, con marcas de Lamport."""

AQUI = ("ana", "bea", "caro")

# region: marcas
def repartir(llegadas):
    """Entrega el de menor marca cuando ya nadie puede adelantarlo."""
    guardados, oido = [], dict.fromkeys(AQUI, 0)
    for marca, de, texto in llegadas:
        oido[de] = marca
        if texto:
            guardados.append((marca, de, texto))
        guardados.sort()
        salen = []
        while guardados and all(oido[otro] >= guardados[0][0]
                                for otro in AQUI):
            salen.append(guardados.pop(0)[2])
        yield marca, de, texto, salen
# endregion


# Cada canal respeta el orden. Un texto vacío es solo «sigo aquí».
LLEGADAS = (
    (3, "bea", "respuesta"),
    (4, "caro", ""),
    (1, "ana", "pregunta"),
    (4, "ana", "errata"),
    (6, "caro", ""),
    (5, "bea", ""),
)
for marca, de, texto, salen in repartir(LLEGADAS):
    print(f"{marca} de {de:4}  {texto or 'sigo aquí':10}"
          f" entrega {', '.join(salen) or '-'}")
