"""Lo que ha vendido una tienda, minuto a minuto, durante un año."""

import random

MINUTOS = 365 * 24 * 60
azar = random.Random(12)
ventas = [azar.randrange(10_000) for _ in range(MINUTOS)]     # céntimos

# region: prefijos
# totales[k] es lo vendido en los k primeros minutos.
totales = [0]
for v in ventas:
    totales.append(totales[-1] + v)


def vendido(l, r):
    """Desde el minuto l hasta el r, sin contar el r."""
    return totales[r] - totales[l]
# endregion


# region: devolucion
def corrige(minuto, cuanto):
    cambiadas = 0
    for k in range(minuto + 1, MINUTOS + 1):
        totales[k] += cuanto
        cambiadas += 1
    return cambiadas
# endregion


def euros(centimos):
    return f"{centimos / 100:,.2f} €".replace(",", " ").replace(".", ",")


print("del minuto 300 al 9000:", euros(vendido(300, 9000)))
assert vendido(300, 9000) == sum(ventas[300:9000])
dia = 24 * 60
for nombre, minuto in (("del 2 de enero", dia),
                       ("del 1 de julio", 181 * dia),
                       ("de ayer", 364 * dia)):
    print(f"devolver algo {nombre}: {corrige(minuto, -1500):,} casillas"
          .replace(",", " "))
    ventas[minuto] -= 1500
assert vendido(0, MINUTOS) == sum(ventas)

# region: treinta-y-dos-bits
print("\ntodo el año:", euros(totales[MINUTOS]))
en_32 = [t % 2**32 for t in totales]               # como un uint32_t
con_signo = [t - 2**32 if t >= 2**31 else t for t in en_32]    # int32_t
print("el mismo total en un int de 32 bits:", euros(con_signo[MINUTOS]))
print("del minuto 500 000 al 501 000:")
print("  con enteros sin límite  ", euros(vendido(500_000, 501_000)))
resta = (en_32[501_000] - en_32[500_000]) % 2**32
print("  restando los de 32 bits ", euros(resta))
# endregion
