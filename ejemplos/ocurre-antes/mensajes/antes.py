"""Qué sucesos ocurren antes que cuáles, sin mirar el reloj."""
import itertools
import sys


# region: antes
def ocurre_antes(sucesos):
    flechas = set()
    for a, b in itertools.permutations(sucesos, 2):
        del_mismo = a["quien"] == b["quien"] and a["orden"] < b["orden"]
        un_mensaje = a["que"].replace("envía", "recibe") == b["que"]
        if del_mismo or un_mensaje and a["que"].startswith("envía"):
            flechas.add((a["orden"], b["orden"]))
    while nuevas := {(a, d) for a, b in flechas
                     for c, d in flechas if b == c} - flechas:
        flechas |= nuevas
    return flechas
# endregion


sucesos = []
for orden, linea in enumerate(open(sys.argv[1])):
    quien, hora, que = linea.split(maxsplit=2)
    sucesos.append({"orden": orden, "quien": quien, "hora": hora,
                    "que": que.strip()})
flechas = ocurre_antes(sucesos)
parejas = list(itertools.combinations(sucesos, 2))
sueltas = [(a, b) for a, b in parejas
           if (a["orden"], b["orden"]) not in flechas
           and (b["orden"], a["orden"]) not in flechas]
print(f"{len(sucesos)} sucesos, {len(parejas)} parejas, "
      f"{len(sueltas)} sin relación:")
for a, b in sueltas:
    a, b = sorted((a, b), key=lambda s: s["hora"])
    print(f"  {a['hora']} {a['quien']:5} {a['que']:10}"
          f"  {b['hora']} {b['quien']:5} {b['que']}")
