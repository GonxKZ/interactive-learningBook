# region: resto
# En `1 + 2 * x`, lo que queda por hacer cuando ya se sabe x:
def resto(x):
    return 1 + 2 * x

print(resto(5), resto(10))
# endregion

# region: elige
def elige(opciones, sigue):
    """Hace lo que queda con cada una de las opciones."""
    for opcion in opciones:
        sigue(opcion)

elige(range(1, 21), lambda a:
elige(range(a, 21), lambda b:
elige(range(b, 30), lambda c:
      print(a, b, c) if a * a + b * b == c * c else None)))
# endregion
