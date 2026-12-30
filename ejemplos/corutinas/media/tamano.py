import sys

def cuenta(hasta):
    for i in range(hasta):
        yield i

c = cuenta(3)
next(c)
print("el generador, parado:", sys.getsizeof(c), "bytes")
