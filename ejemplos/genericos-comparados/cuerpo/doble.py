import sys


def doble[T](figura: T) -> float:
    return 2 * figura.area()


print("empieza")
if "usar" in sys.argv:
    doble(7)
