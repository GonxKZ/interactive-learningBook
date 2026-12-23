"""Las dos maneras de salir de la duda: una red que se porta bien, y una
moneda."""

from functools import cache

from explorar import explora
from ronda import TODAS, acaba, propone, ronda

# Rondas que puede llevar una máquina a otra. He probado con más, hasta
# siete rondas, y a quien reparte no le sirve de nada.
ADELANTO = 2
OYE = [[tuple(sorted((p, q))) for q in TODAS if q != p] + [TODAS]
       for p in TODAS]


# region: calma
def calma(estado):
    """Rondas que faltan si desde ahora todas oyen a todas las vivas."""
    valores, decidido, par, muerta = estado
    vivas = tuple(p for p in TODAS if p != muerta)
    for rondas in range(1, 10):
        oye = {p: vivas for p in vivas}
        valores, ahora = ronda(valores, oye, oye, 1 - par)
        decidido = [a if d is None else d for d, a in zip(decidido, ahora)]
        par = 1 - par
        if all(decidido[p] is not None for p in vivas):
            return rondas
# endregion


# region: moneda
@cache
def sin_decidir(rondas, dicho):
    """La probabilidad de que no decida nadie en esas rondas, si en los
    empates cada una tira su moneda. Quien reparte ve cada moneda al salir,
    y elige en cada paso qué máquina sigue y a quién ha oído.

    `dicho[p]` es lo que ha ido mandando `p`, que en cada ronda es su valor
    y su propuesta."""
    hechas = (min(map(len, dicho)) - 1) // 2
    if hechas:
        return sin_decidir(rondas - hechas,
                           tuple(suyo[2 * hechas:] for suyo in dicho))
    peor = float(rondas == 0)
    for p, suyo in enumerate(dicho):
        van = len(suyo)
        if van > 2 * min(rondas, ADELANTO):
            continue
        for oye in OYE[p]:
            if any(len(dicho[q]) < van for q in oye):
                continue            # eso todavía no lo ha mandado
            oido = [dicho[q][van - 1] for q in oye]
            if van % 2:
                sale = [propone(oido)]
            else:
                cara, cruz = acaba(oido, 0), acaba(oido, 1)
                if cara[1] is not None:
                    continue        # así decidiría, y no le conviene
                sale = [cara[0], cruz[0]]
            sigue = [sin_decidir(rondas, dicho[:p] + ((*suyo, dice),)
                                 + dicho[p + 1:]) for dice in sale]
            peor = max(peor, sum(sigue) / len(sigue))
    return peor
# endregion


grafo, _ = explora()
for texto, hay_muerta in (("con las tres vivas", False),
                          ("con una muerta", True)):
    peor = max(calma(e) for e in grafo if (e[3] is not None) == hay_muerta)
    print(f"si la red se calma, {texto:18} se decide en {peor}"
          f" {'ronda' if peor == 1 else 'rondas'} como mucho")
print()
print("con monedas, rondas y probabilidad de seguir sin decidir")
for rondas in 1, 2, 3, 5, 10, 20, 40:
    p = sin_decidir(rondas, ((0,), (1,), (1,)))
    print(f"  {rondas:2}   {p:.4f}".replace(".", ","))
