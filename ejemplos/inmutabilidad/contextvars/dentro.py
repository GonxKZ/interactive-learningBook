import gc
import sys
from collections import Counter
from contextvars import ContextVar, copy_context

variables = [ContextVar(f"v{i}") for i in range(1000)]
for i, v in enumerate(variables):
    v.set(i)

def nodos(objeto, vistos):
    """Los objetos de clase hamt a los que se llega desde `objeto`."""
    for otro in gc.get_referents(objeto):
        if type(otro).__name__.startswith("hamt") and id(otro) not in vistos:
            vistos[id(otro)] = otro
            nodos(otro, vistos)
    return vistos

antes = copy_context()
de_antes = nodos(antes, {})
print("clases:", *sorted({type(o).__name__ for o in de_antes.values()}))
print("objetos: más de", len(de_antes) // 100 * 100)
for clase in ("hamt_array_node", "hamt_bitmap_node"):
    ocupan = {sys.getsizeof(o) for o in de_antes.values() if type(o).__name__ == clase}
    print(clase, "ocupa", min(ocupan), "bytes" + (" o más" if len(ocupan) > 1 else ""))

nuevos = Counter()
for v in variables:
    despues = antes.copy()
    despues.run(v.set, "otro valor")
    nuevos[len(nodos(despues, {}).keys() - de_antes.keys())] += 1
print("al cambiar una variable, lo normal es que haya", nuevos.most_common(1)[0][0], "nuevos")
