import time

x, z = [], 1
for _ in range(1 << 24):
    z = (z * 1664525 + 1013904223) % 2**32
    x.append((z >> 8) / 2**24)


def bucle():
    s = 0.0
    for v in x:
        s += v
    return s


def medir(nombre, cuenta):
    mejor = float("inf")
    for _ in range(5):
        antes = time.perf_counter()
        s = cuenta()
        mejor = min(mejor, time.perf_counter() - antes)
    print(f"{nombre:34} {mejor * 1000:8.2f} ms   {s:.1f}")


medir("Python, con un bucle", bucle)
medir("Python, con sum(x)", lambda: sum(x))
