import dis

# region: funcion
def mover(x, v):
    x = x + v * 2
    return x - 1
# endregion

dis.dis(mover)
print("pila:", mover.__code__.co_stacksize)
