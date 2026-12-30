# region: xif
def xif(m, n1, n2):
    return n1 if m == 0 else n2

def factorial(n):
    return xif(n, 1, n * factorial(n - 1))
# endregion

# region: condicional
def factorial_de_verdad(n):
    return 1 if n == 0 else n * factorial_de_verdad(n - 1)
# endregion

for nombre, f in (("con XIF", factorial), ("con la condicional", factorial_de_verdad)):
    try:
        print(f"{nombre}: {f(5)}")
    except RecursionError:
        print(f"{nombre}: demasiadas llamadas")
