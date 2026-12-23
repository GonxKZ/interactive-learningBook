"""El mismo atasco, con clientes que se van si no se les contesta en un segundo."""

from collections import Counter

from reloj import SEGUNDO, atiende, cada

contestadas, a_tiempo = Counter(), Counter()
# region: a-tiempo
for llegada, sale in atiende(range(0, 60 * SEGUNDO, cada(1200))):
    segundo = sale // SEGUNDO
    contestadas[segundo] += 1
    if sale - llegada <= SEGUNDO:
        a_tiempo[segundo] += 1
# endregion

print("en el segundo   contesta   a tiempo")
for segundo in (1, 3, 5, 7, 10, 30):
    print(f"{segundo:>13} {contestadas[segundo]:>10} {a_tiempo[segundo]:>10}")
