"""Llena una página de reservas, borra unas cuantas y vuelve a meter."""

from pagina import NoCabe, Pagina


def reserva(n):
    nombre = ("Ana Gil", "Bea Molina", "Teo Zamora", "Carla Díaz")[n % 4]
    return f"EX3520;{n // 6 + 1}{'ABCDEF'[n % 6]};{nombre}".encode()


def cuenta(que):
    vivas = sum(pagina.ranura(i)[1] > 0
                for i in range(pagina.cabecera()[0]))
    print(f"{que:26}{pagina.cabecera()[0]:8}{vivas:8}"
          f"{pagina.libres():8}  {pagina.ranura(9)[0]:7}")


pagina, n = Pagina(), 0
print("                           ranuras   vivas  libres"
      "  la 9 en")
try:
    while True:
        pagina.mete(reserva(n))
        n += 1
except NoCabe:
    cuenta("llena")

# region: borrar
for i in range(0, n, 2):
    pagina.borra(i)
cuenta("se borra una de cada dos")
try:
    pagina.mete(reserva(n))
except NoCabe:
    print("la siguiente no cabe")

novena = pagina.saca(9)
pagina.compacta()
assert pagina.saca(9) == novena
cuenta("se compacta")
pagina.mete(reserva(n))
cuenta("y ahora sí cabe")
# endregion
