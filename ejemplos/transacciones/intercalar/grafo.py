import re
import sys
from graphlib import CycleError, TopologicalSorter


# region: grafo
def flechas(historia):
    """Las parejas (a, b) en las que a tiene que ir antes que b."""
    pasos = re.findall(r"(([rw])(\d)\((\w)\))", historia)
    for i, (paso, op, tx, dato) in enumerate(pasos):
        for otro, su_op, su_tx, su_dato in pasos[i + 1:]:
            if tx != su_tx and dato == su_dato and "w" in op + su_op:
                yield tx, su_tx, f"{paso} {otro}"


def en_que_orden(historia):
    antes = {tx: set() for tx in re.findall(r"\d", historia)}
    for a, b, _ in flechas(historia):
        antes[b].add(a)
    return list(TopologicalSorter(antes).static_order())
# endregion


if __name__ == "__main__":
    for historia in sys.argv[1:]:
        print(historia)
        for a, b, motivo in flechas(historia):
            print(f"  {a} antes que {b}, por {motivo}")
        try:
            print("  vale como", ", ".join(en_que_orden(historia)))
        except CycleError as error:
            print("  ciclo:", " -> ".join(reversed(error.args[1])))
