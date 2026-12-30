"""Mínimos en dos miradas, y la carpeta que comparten dos archivos."""

import random


# region: tabla
def dispersa(a, junta):
    """tabla[p][k] junta los 2**p que empiezan en el k."""
    tabla, largo = [list(a)], 1
    while 2 * largo <= len(a):
        antes = tabla[-1]
        tabla.append([junta(antes[k], antes[k + largo])
                      for k in range(len(a) - 2 * largo + 1)])
        largo *= 2
    return tabla


def entre(tabla, junta, l, r):
    """De la l a la r, sin contar la r, con dos trozos que se pisan."""
    p = (r - l).bit_length() - 1
    return junta(tabla[p][l], tabla[p][r - 2**p])
# endregion


azar = random.Random(3)
a = [azar.randrange(1, 100) for _ in range(300)]
for nombre, junta, todos in (("mínimo", min, min), ("máximo", max, max),
                             ("suma", lambda x, y: x + y, sum)):
    tabla = dispersa(a, junta)
    bien = sum(entre(tabla, junta, l, r) == todos(a[l:r])
               for l in range(300) for r in range(l + 1, 301))
    print(f"{nombre:7} {bien:6} de {300 * 301 // 2} intervalos bien")
print("casillas guardadas para 300:", sum(map(len, dispersa(a, min))))

# region: carpetas
DISCO = {"ana": {"fotos": {"verano": {"mar.jpg": 0, "faro.jpg": 0},
                           "boda.jpg": 0},
                 "notas.txt": 0},
         "luis": {"tesis.pdf": 0}}


def paseo(nombre, dentro, hondo, visto, primera):
    """Entra en cada carpeta y apunta también cada vez que vuelve."""
    primera[nombre] = len(visto)
    visto.append((hondo, nombre))
    if dentro:
        for otro, suyo in dentro.items():
            paseo(otro, suyo, hondo + 1, visto, primera)
            visto.append((hondo, nombre))
# endregion


visto, primera = [], {}
paseo("/", DISCO, 0, visto, primera)
print("\npaseo:", *(nombre for _, nombre in visto))
print("hondo:", *(hondo for hondo, _ in visto))
tabla = dispersa(visto, min)
for x, y in (("mar.jpg", "boda.jpg"), ("faro.jpg", "notas.txt"),
             ("notas.txt", "tesis.pdf")):
    l, r = sorted((primera[x], primera[y]))
    print(f"{x} y {y} comparten {entre(tabla, min, l, r + 1)[1]}")
