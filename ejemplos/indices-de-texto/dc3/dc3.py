"""El array de sufijos en tiempo lineal, por tercios."""

import random


# region: por-cifras
def por_cifras(cuales, cifra, hasta):
    """Una pasada de recuento. Los que empatan se quedan como estaban."""
    cubos = [[] for _ in range(hasta + 1)]
    for i in cuales:
        cubos[cifra(i)].append(i)
    return [i for cubo in cubos for i in cubo]
# endregion


# region: dc3
def dc3(t):
    """`t` es una lista de números de 1 a len(t)."""
    n, mayor = len(t), max(t, default=0)
    if n < 2:
        return list(range(n))
    t = t + [0, 0, 0]

    # Los que empiezan en 1, 2, 4, 5, 7, 8…, por sus tres primeras letras.
    # Si n deja 1 entra también el final vacío, para que el que empieza en
    # n - 1, que es del otro tercio, tenga detrás uno con puesto.
    dos_tercios = [i for i in range(n + n % 3 % 2) if i % 3]
    for k in 2, 1, 0:
        dos_tercios = por_cifras(dos_tercios, lambda i: t[i + k], mayor)

    # El puesto de cada trío pasa a ser una letra nueva.
    letra, va, antes = {}, 0, None
    for i in dos_tercios:
        if t[i:i + 3] != antes:
            va, antes = va + 1, t[i:i + 3]
        letra[i] = va
    if va < len(dos_tercios):              # hay empates, y se repite
        seguidos = [i for r in (1, 2) for i in range(r, n + 1, 3)
                    if i in letra]
        corto = dc3([letra[i] for i in seguidos])
        dos_tercios = [seguidos[j] for j in corto]
    puesto = {i: p for p, i in enumerate(dos_tercios, 1)}

    # El otro tercio. Una letra, y el final que sigue ya tiene puesto.
    tercio = [i - 1 for i in dos_tercios if i % 3 == 1]
    tercio = por_cifras(tercio, lambda i: t[i], mayor)

    return mezcla(t, n, dos_tercios, tercio, puesto)
# endregion


# region: mezcla
def mezcla(t, n, dos_tercios, tercio, puesto):
    def antes(i, j):
        """¿Va el final i, de los dos tercios, delante del j?"""
        if i % 3 == 1:
            return ((t[i], puesto.get(i + 1, 0))
                    < (t[j], puesto.get(j + 1, 0)))
        return ((t[i], t[i + 1], puesto.get(i + 2, 0))
                < (t[j], t[j + 1], puesto.get(j + 2, 0)))

    sale, a, b = [], 0, 0
    while a < len(dos_tercios) and b < len(tercio):
        if antes(dos_tercios[a], tercio[b]):
            sale.append(dos_tercios[a])
            a += 1
        else:
            sale.append(tercio[b])
            b += 1
    return [i for i in sale + dos_tercios[a:] + tercio[b:] if i < n]
# endregion


def en_numeros(texto):
    letras = sorted(set(texto))
    return [letras.index(c) + 1 for c in texto]


def a_mano(texto):
    return sorted(range(len(texto)), key=lambda i: texto[i:])


print("patata ", dc3(en_numeros("patata")))
azar, bien = random.Random(2), 0
for _ in range(20_000):
    texto = "".join(azar.choices("abc", k=azar.randrange(1, 40)))
    bien += dc3(en_numeros(texto)) == a_mano(texto)
print("de 20000 textos al azar, bien", bien)
