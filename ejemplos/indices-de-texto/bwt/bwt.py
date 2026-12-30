"""La transformada de Burrows y Wheeler, su vuelta atrás y la búsqueda."""

import random
import sys


# region: transforma
def transforma(texto):
    """`texto` acaba en $, que no sale en ningún otro sitio."""
    vueltas = sorted(texto[i:] + texto[:i] for i in range(len(texto)))
    return "".join(fila[-1] for fila in vueltas)
# endregion


# region: lf
def cuentas(ultima):
    """`antes[c]`, cuántas letras del texto son menores que `c`.
    `van[c][i]`, cuántas `c` hay en las `i` primeras filas de L."""
    antes = {c: sum(d < c for d in ultima) for c in set(ultima)}
    van = {c: [0] for c in antes}
    for letra in ultima:
        for c in van:
            van[c].append(van[c][-1] + (c == letra))
    return antes, van
# endregion


# region: vuelve
def vuelve(ultima):
    """El texto, de atrás adelante, saltando de L a F."""
    antes, van = cuentas(ultima)
    fila, texto = 0, "$"
    while ultima[fila] != "$":
        letra = ultima[fila]
        texto = letra + texto
        fila = antes[letra] + van[letra][fila]
    return texto
# endregion


# region: busca
def filas(patron, ultima, antes, van, cuenta=print):
    """Las filas que empiezan por el patrón, leyéndolo del final al
    principio."""
    desde, hasta = 0, len(ultima)
    for letra in reversed(patron):
        if letra not in antes:
            return 0, 0
        desde = antes[letra] + van[letra][desde]
        hasta = antes[letra] + van[letra][hasta]
        cuenta(f"  {letra}  de la {desde} a la {hasta}, sin contarla")
        if desde >= hasta:
            break
    return desde, hasta
# endregion


def vueltas():
    texto = "patata$"
    orden = sorted(texto[i:] + texto[:i] for i in range(len(texto)))
    ultima = transforma(texto)
    antes, van = cuentas(ultima)
    print("fila  F       L    de L a F")
    for n, fila in enumerate(orden):
        letra = fila[-1]
        print(f"{n:4}  {fila[0]} {fila[1:-1]} {letra}"
              f"{antes[letra] + van[letra][n]:9}")
    print(f"\nL es {ultima}, y al volver sale {vuelve(ultima)}")


def busquedas():
    ultima = transforma("patata$")
    antes, van = cuentas(ultima)
    for patron in "ata", "pata", "tapa":
        print(f"«{patron}»")
        desde, hasta = filas(patron, ultima, antes, van)
        print(f"  sale {max(hasta - desde, 0)} veces\n")
    azar, bien = random.Random(6), 0
    for _ in range(20_000):
        t = "".join(azar.choices("abc", k=azar.randrange(1, 30)))
        p = "".join(azar.choices("abc", k=azar.randrange(1, 5)))
        ultima = transforma(t + "$")
        desde, hasta = filas(p, ultima, *cuentas(ultima),
                             cuenta=lambda _: None)
        hay = sum(t.startswith(p, i) for i in range(len(t)))
        bien += vuelve(ultima) == t + "$" and hasta - desde == hay
    print("de 20000 textos al azar, vuelven y cuentan bien", bien)


vueltas() if sys.argv[1] == "vueltas" else busquedas()
