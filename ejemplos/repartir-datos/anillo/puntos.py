"""Cuánto guarda la máquina más cargada según los puntos que tenga cada
una. Diez máquinas y muchos círculos distintos."""

from statistics import mean

from anillo import Anillo, sitio

ENTERO = 2 ** 64


def cargas(anillo):
    """Qué parte del círculo le toca a cada una, sobre lo justo."""
    suyo, antes = {}, anillo.circulo[-1][0] - ENTERO
    for punto, maquina in anillo.circulo:
        suyo[maquina] = suyo.get(maquina, 0) + punto - antes
        antes = punto
    return [parte * len(suyo) / ENTERO for parte in suyo.values()]


def de_quien_se_queda(anillo, maquina):
    """Entre cuántas se reparte lo suyo si se cae."""
    orden = [quien for _, quien in anillo.circulo]
    return len({siguiente for quien, siguiente in
                zip(orden, orden[1:] + orden[:1])
                if quien == maquina and siguiente != maquina})


print("puntos   la más cargada   la menos   si se cae una, la heredan")
for puntos in 1, 10, 100, 1000:
    mas, menos, heredan = [], [], []
    for prueba in range(200 if puntos < 1000 else 20):
        anillo = Anillo(puntos)
        for n in range(10):
            anillo.entra(f"{prueba}-{n}")
        todas = cargas(anillo)
        mas.append(max(todas))
        menos.append(min(todas))
        heredan.append(de_quien_se_queda(anillo, f"{prueba}-0"))
    print(f"{puntos:6}{mean(mas):15.2f}{mean(menos):13.2f}"
          f"{mean(heredan):15.0f}")
