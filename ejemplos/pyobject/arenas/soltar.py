import sys

def ocupa():
    """Los MiB de memoria física que tiene el proceso."""
    with open("/proc/self/statm") as datos:
        return int(datos.read().split()[1]) * 4 // 1024

print("al empezar:        ", ocupa())
todos = [object() for i in range(5_000_000)]
print("con cinco millones:", ocupa())
if sys.argv[1] == "algunos":
    guardados = todos[::4000]
del todos
print("después del del:   ", ocupa())
