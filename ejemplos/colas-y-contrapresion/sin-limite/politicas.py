"""La cola tiene 500 sitios y se llena. Cuatro cosas que se pueden hacer."""

from collections import deque

from reloj import ATENDER, SEGUNDO, cada

SITIOS = 500


# region: politicas
def un_minuto(al_llenarse):
    cola, fuera, libre = deque(), deque(), 0
    cuenta = dict(buenas=0, peores=0, tiradas=0, espera=0)

    def avanza(ahora):
        """Atiende todo lo que dé tiempo a empezar antes de «ahora»."""
        nonlocal libre
        while cola and max(libre, cola[0]) < ahora:
            aprieta = al_llenarse == "servir peor" and len(cola) > SITIOS // 2
            llegada = cola.popleft()
            libre = max(libre, llegada) + (ATENDER // 3 if aprieta else ATENDER)
            cuenta["peores" if aprieta else "buenas"] += 1
            cuenta["espera"] = max(cuenta["espera"], libre - llegada)
            if fuera:
                cola.append(fuera.popleft())

    for llegada in range(0, 60 * SEGUNDO, cada(1200)):
        avanza(llegada)
        if len(cola) < SITIOS:
            cola.append(llegada)
        elif al_llenarse == "bloquear":
            fuera.append(llegada)
        else:
            cuenta["tiradas"] += 1
            if al_llenarse == "tirar lo más viejo":
                cola.popleft()
                cola.append(llegada)
    cuenta["fuera"] = len(fuera)
    return cuenta
# endregion


print("                     buenas   peores   tiradas   esperan fuera   lo que más ha esperado")
for politica in ("bloquear", "tirar lo que llega", "tirar lo más viejo", "servir peor"):
    c = un_minuto(politica)
    print(
        f"{politica:<18} {c['buenas']:>8} {c['peores']:>8} {c['tiradas']:>9} {c['fuera']:>15}"
        f" {c['espera'] / SEGUNDO:>22.2f} s"
    )
