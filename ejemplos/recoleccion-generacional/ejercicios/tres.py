# Tres objetos viejos y dos nuevos. Quién queda apuntado después de cada escritura.
viejos = {"a": [None, None], "b": [None, None], "c": [None, None]}
nuevos = {"n": [None], "m": [None]}
recordados = set()

for objeto, hueco, valor in [("a", 0, "n"), ("n", 0, "b"), ("b", 0, "c"), ("c", 1, "m"), ("a", 0, None)]:
    (viejos | nuevos)[objeto][hueco] = valor
    if objeto in viejos and valor in nuevos:
        recordados.add(objeto)
    print(f"{objeto}.{hueco} = {valor}:".ljust(12), sorted(recordados))
