"""Una cola con 100 sitios. ¿Cuánto tiempo pasa casi vacía, a medias y casi llena?"""

from cola import simula

print("llegan por segundo   hasta 25   de 26 a 74   75 o más")
# region: extremos
for llegan in (900, 990, 1000, 1010, 1100):
    _, rato_con = simula(llegan, 0.001, 300_000, sitio=100)
    total = sum(rato_con.values())
    pocos = sum(rato for dentro, rato in rato_con.items() if dentro <= 25) / total
    muchos = sum(rato for dentro, rato in rato_con.items() if dentro >= 75) / total
    print(f"{llegan:>18} {pocos:>10.0%} {1 - pocos - muchos:>12.0%} {muchos:>10.0%}")
# endregion
