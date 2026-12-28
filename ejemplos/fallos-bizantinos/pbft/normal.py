"""Una orden con el primario leal y todas las copias bien, y los mensajes
que cuesta según cuántos traidores haya que aguantar."""

import sys
from collections import Counter

from replica import Reglas, Replica


# region: corre
def corre(f):
    """Reparte los mensajes en el orden en que se mandan."""
    copias = 3 * f + 1
    todas = [Replica(n, Reglas(copias, 2 * f + 1)) for n in range(copias)]
    correo = todas[0].manda("propone", "paga a Ana")
    todas[0].aceptada[0] = correo[0]
    mandados = Counter(cliente=1)
    for mensaje in correo:                  # la lista crece mientras tanto
        for otra in todas:
            if otra.yo != mensaje.quien:
                mandados[mensaje.tipo] += 1
                correo += otra.recibe(mensaje)
    assert all(una.hechas == ["paga a Ana"] for una in todas)
    mandados["respuesta"] = copias
    return copias, mandados
# endregion


if sys.argv[1] == "fases":
    copias, mandados = corre(1)
    print("con cuatro copias")
    for tipo, cuantos in mandados.items():
        print(f"  {tipo:12}{cuantos:4}")
    print(f"  {'en total':12}{mandados.total():4}")
else:
    print("averiadas   si mienten          si solo se paran")
    print("            copias   mensajes   copias   mensajes")
    for f in 1, 2, 3, 4, 10:
        copias, mandados = corre(f)
        # Con un líder y sin mentiras: la petición, la orden a cada una,
        # sus contestaciones y la respuesta.
        otras = 2 * f + 1
        print(f"{f:9}{copias:9}{mandados.total():11}{otras:9}"
              f"{2 * otras:11}")
