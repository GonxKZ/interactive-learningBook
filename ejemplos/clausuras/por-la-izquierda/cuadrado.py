from functools import Placeholder, partial

al_reves = partial(pow, 2)
print([al_reves(x) for x in range(6)])

con_nombre = partial(pow, exp=2)
con_hueco = partial(pow, Placeholder, 2)
con_lambda = lambda x: pow(x, 2)
print([con_nombre(x) for x in range(6)], con_hueco(5), con_lambda(5))
