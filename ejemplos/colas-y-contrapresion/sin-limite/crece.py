"""Llegan 1200 por segundo y se atienden 1000."""

from reloj import SEGUNDO, atiende, cada

MENSAJE = 1024

print("ha pasado     en la cola   el que llega espera   ocupan")
for segundos, nombre in ((1, "1 segundo"), (60, "1 minuto"), (3600, "1 hora"), (86_400, "1 día")):
    # region: crece
    en_la_cola = (1200 - 1000) * segundos
    espera = en_la_cola / 1000
    ocupan = en_la_cola * MENSAJE / 2**20
    # endregion
    print(f"{nombre:<10} {en_la_cola:>13} {espera:>19.1f} s {ocupan:>8.1f} MiB")

# La cuenta de arriba, comprobada con cada mensaje durante un minuto.
ultima, sale = list(atiende(range(0, 60 * SEGUNDO, cada(1200))))[-1]
assert abs((sale - ultima) / SEGUNDO - 12) < 0.01
