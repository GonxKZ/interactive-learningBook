"""Un foro repartido en tres máquinas que se mandan copias."""

# region: historia
# Una línea por suceso, en el orden en que pasan de verdad.
# «>copia» es enviar y «<copia», recibir.
HISTORIA = """\
norte  Ana pregunta
este   Caro sube una foto
norte  >pregunta
sur    <pregunta
norte  Ana corrige una errata
sur    Bea contesta
sur    >respuesta
este   <respuesta
este   Caro da las gracias
"""
# endregion

MAQUINAS = ("norte", "sur", "este")


def sucesos(texto=HISTORIA):
    """Pares de máquina y qué hace."""
    return [tuple(linea.split(None, 1)) for linea in texto.splitlines()]
