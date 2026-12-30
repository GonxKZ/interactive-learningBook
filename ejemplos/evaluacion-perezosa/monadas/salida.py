# region: monada
def unidad(a):
    return "", a

def ata(m, k):
    salida, a = m
    mas_salida, b = k(a)
    return salida + mas_salida, b

def di(texto):
    return texto + "; ", None
# endregion

# region: programa
def raiz_entera(n):
    r = 0
    while (r + 1) * (r + 1) <= n:
        r = r + 1
    return ata(di(f"la raíz de {n} es {r}"), lambda _: unidad(r))

print(ata(raiz_entera(1300), raiz_entera))
# endregion

# region: leyes
m, k, h = raiz_entera(81), raiz_entera, lambda a: ata(di(f"sale {a}"), lambda _: unidad(a + 1))
print("unidad por la izquierda:", ata(unidad(16), k) == k(16))
print("unidad por la derecha:  ", ata(m, unidad) == m)
print("asociativa:             ", ata(ata(m, k), h) == ata(m, lambda a: ata(k(a), h)))
# endregion
