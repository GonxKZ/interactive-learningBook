import gc

class Particula:
    pass

n = 1000
p = Particula()
for nombre, x in [("un número", n), ("un texto", "hola"),
                  ("una lista vacía", []), ("un diccionario", {}),
                  ("una partícula", p), ("su clase", Particula),
                  ("un par de números", (n, n)),
                  ("un número y una lista", (n, []))]:
    print(f"{gc.is_tracked(x)!s:5}  {nombre}")

suma = (n,) + (n,)
print(f"{gc.is_tracked(suma)!s:5}  la suma de dos tuplas")
gc.collect()
print(f"{gc.is_tracked(suma)!s:5}  la misma, tras recolectar")
