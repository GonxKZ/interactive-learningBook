"""Cambiar un programa por otro ruta a ruta, sin que se note desde fuera."""

import random

import viejo


# region: nuevo
def precio(km, maletas):
    """Como dice el manual: once céntimos el kilómetro y 30 euros la maleta."""
    return round(km * 0.11 + maletas * 30)


def precio_corregido(km, maletas):
    """Como lo hacía de verdad."""
    if km < 500:
        maletas -= maletas == 2      # la segunda sale gratis en los cortos
    return int(km * 0.11 + maletas * 30)
# endregion


# region: fachada
RUTAS = {"precio": viejo.precio, "asiento": viejo.asiento,
         "factura": viejo.factura}


def fachada(ruta, *datos):
    return RUTAS[ruta](*datos)


def a_la_sombra(ruta, nueva, peticiones):
    """Contesta la vieja. La nueva solo se compara."""
    return [(datos, fachada(ruta, *datos), nueva(*datos))
            for datos in peticiones
            if fachada(ruta, *datos) != nueva(*datos)]
# endregion


azar = random.Random(2001)
peticiones = [(azar.randrange(200, 9000), azar.choice([0, 1, 1, 2]))
              for _ in range(1000)]

distintas = a_la_sombra("precio", precio, peticiones)
print(len(distintas), "respuestas distintas de", len(peticiones))
for (km, maletas), era, sale in distintas[:2] + [
        d for d in distintas if d[1] - d[2] < -1][:2]:
    print(f"  {km} km y {maletas} maletas: {era}, y la nueva dice {sale}")

print(len(a_la_sombra("precio", precio_corregido, peticiones)),
      "al copiar lo que hacía")
RUTAS["precio"] = precio_corregido       # y ahora contesta la nueva
for ruta, funcion in RUTAS.items():
    quien = "la vieja" if funcion.__module__ == "viejo" else "la nueva"
    print(f"{ruta:8} la contesta {quien}")
