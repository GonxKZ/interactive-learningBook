"""El mismo orden para todos, sin encargada, con marcas de Lamport."""

# region: historia
# Lo que hace cada una, en el orden en que pasa. Un texto que empieza por
# «sigo» no dice nada, solo que sigue ahí.
HISTORIA = """
ana   manda   pregunta
bea   recibe  pregunta
bea   manda   respuesta
ana   manda   errata
caro  recibe  respuesta
caro  manda   sigo-caro
caro  recibe  pregunta
caro  recibe  errata
ana   recibe  respuesta
ana   manda   sigo-ana
caro  recibe  sigo-ana
"""
# endregion

AQUI = ("ana", "bea", "caro")


def llegadas_a(quien):
    """Lo que recibe una persona, también de sí misma, con sus marcas."""
    reloj, mensajes = dict.fromkeys(AQUI, 0), {}
    for linea in HISTORIA.split("\n")[1:-1]:
        yo, que, texto = linea.split()
        if que == "manda":
            reloj[yo] += 1
            mensajes[texto] = reloj[yo], yo, texto
        else:
            reloj[yo] = max(reloj[yo], mensajes[texto][0]) + 1
        if yo == quien:
            yield mensajes[texto]


# region: marcas
def repartir(llegadas):
    """Entrega el de menor marca cuando ya nadie puede adelantarlo."""
    guardados, oido = [], dict.fromkeys(AQUI, 0)
    for marca, de, texto in llegadas:
        oido[de] = marca
        if not texto.startswith("sigo"):
            guardados.append((marca, de, texto))
        guardados.sort()
        salen = []
        while guardados and all(oido[otra] >= guardados[0][0]
                                for otra in AQUI):
            salen.append(guardados.pop(0)[2])
        yield marca, de, texto, salen
# endregion


for marca, de, texto, salen in repartir(llegadas_a("caro")):
    print(f"{marca} de {de:4}  {texto:10} entrega {', '.join(salen) or '-'}")
