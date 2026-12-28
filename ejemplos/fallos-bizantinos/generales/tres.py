"""Un comandante, dos tenientes y como mucho un traidor. Se prueban todas
las maneras de contestar y de decidir, a ver si hay alguna que valga."""

from itertools import product

ORDENES = "atacar", "retirada"
OIDO = list(product(ORDENES, repeat=2))


# region: maneras
def maneras():
    """Un teniente recibe una orden y le cuenta algo al otro. Después
    decide, con lo que ha oído del comandante y lo que le ha contado el
    otro. Una manera de actuar es una respuesta para cada caso."""
    for cuenta in product(ORDENES, repeat=2):
        for decide in product(ORDENES, repeat=4):
            yield dict(zip(ORDENES, cuenta)), dict(zip(OIDO, decide))
# endregion


# region: aguanta
def aguanta_a_un_teniente(uno, otro):
    """El comandante es leal, y al que miente se le deja contar lo que
    quiera. El otro tiene que obedecer al comandante."""
    return all(decide[orden, mentira] == orden
               for _, decide in (uno, otro)
               for orden, mentira in product(ORDENES, repeat=2))


def aguanta_al_comandante(uno, otro):
    """El comandante le dice a cada uno lo que quiere. Los dos son leales
    y tienen que acabar haciendo lo mismo."""
    (cuenta_1, decide_1), (cuenta_2, decide_2) = uno, otro
    return all(decide_1[a_uno, cuenta_2[a_otro]]
               == decide_2[a_otro, cuenta_1[a_uno]]
               for a_uno, a_otro in product(ORDENES, repeat=2))
# endregion


parejas = list(product(maneras(), repeat=2))
teniente = [una for una in parejas if aguanta_a_un_teniente(*una)]
comandante = [una for una in parejas if aguanta_al_comandante(*una)]
print(f"maneras de actuar los dos tenientes     {len(parejas):5}")
print(f"aguantan a un teniente traidor          {len(teniente):5}")
print(f"aguantan a un comandante traidor        {len(comandante):5}")
print(f"aguantan a cualquiera de los dos        "
      f"{sum(una in comandante for una in teniente):5}")
