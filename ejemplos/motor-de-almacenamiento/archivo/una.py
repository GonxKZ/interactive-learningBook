"""Busca una reserva por su número, y cuenta qué páginas ha leído."""

import sys

from lector import Archivo, busca, raices

numero = int(sys.argv[1])
archivo = Archivo("reservas.db")
raiz = raices(archivo)["reservas"]
pagina, i = busca(archivo, raiz, numero)
clave, donde = pagina.celda(i)

for n in archivo.leidas[1:]:
    una = archivo.lee(n)
    que = "hoja" if una.es_hoja else "nodo"
    print(f"página {n:5}  {que} con {una.cuantas} ranuras")
print(f"ranura {i}, byte {pagina.ranura(i)}: {clave}", *pagina.fila(donde)[1:])
