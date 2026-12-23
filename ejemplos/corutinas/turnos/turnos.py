from collections import deque

# region: planificador
def por_turnos(*fibras):
    cola = deque(fibras)
    while cola:
        fibra = cola.popleft()
        try:
            next(fibra)
        except StopIteration:
            continue
        cola.append(fibra)
# endregion

# region: tareas
def cuece(plato, minutos):
    for minuto in range(1, minutos + 1):
        print(f"{plato}, minuto {minuto}")
        yield

por_turnos(cuece("arroz", 3), cuece("huevo", 1), cuece("pasta", 2))
# endregion
