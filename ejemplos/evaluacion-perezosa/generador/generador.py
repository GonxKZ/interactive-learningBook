import inspect
import sys

# region: cuenta
def cuenta(hasta):
    i = 0
    while i < hasta:
        yield i
        i = i + 1
# endregion

g = cuenta(3)
print("recién creado:", inspect.getgeneratorstate(g))
print("next da", next(g))
print("después:", inspect.getgeneratorstate(g), "con", g.gi_frame.f_locals)
print("ocupa", sys.getsizeof(g), "bytes")
print("con cuenta(10**9) ocupa", sys.getsizeof(cuenta(10**9)), "bytes")
print("lo que le quedaba:", list(g))
