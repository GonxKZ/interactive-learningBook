"""Los mismos tres mensajes, llegando en todos los órdenes."""

from itertools import permutations

from difusion import Causal, Fifo, Mensaje, SinMas, Total

# region: mensajes
# Ana pregunta y luego corrige. Bea contesta habiendo visto solo la
# pregunta. La encargada los ha numerado según le han llegado.
MENSAJES = (
    Mensaje("pregunta", 0, 0, (0, 0, 0), 0),
    Mensaje("respuesta", 1, 0, (1, 0, 0), 1),
    Mensaje("errata", 0, 1, (1, 0, 0), 2),
)
# endregion

print(f"{'le llegan a Caro':20}", *(f"{c.__name__:9}" for c in
                                   (SinMas, Fifo, Causal, Total)))
for orden in permutations(MENSAJES):
    fila = []
    for clase in (SinMas, Fifo, Causal, Total):
        caro = clase()
        salen = [m for llega in orden for m in caro.llega(llega)]
        fila.append(" ".join(m.texto[0] for m in salen))
    print(f"{' '.join(m.texto[0] for m in orden):20}",
          *(f"{f:9}" for f in fila))
