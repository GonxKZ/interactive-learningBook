import sys
from functools import partial

def mueve(v, dt, x):
    return x + v * dt

# region: maneras
una_a_una = lambda v: lambda dt: lambda x: x + v * dt
a_3_por_segundo = partial(mueve, 3)
un_paso = partial(a_3_por_segundo, 0.5)
# endregion

print(una_a_una(3)(0.5)(10), a_3_por_segundo(0.5, 10), un_paso(10))
print("un_paso guarda la función", un_paso.func.__name__, "y los argumentos", un_paso.args)
print("bytes de un_paso:", sys.getsizeof(un_paso) + sys.getsizeof(un_paso.args))
