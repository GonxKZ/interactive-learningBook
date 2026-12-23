"""Con cuántas máquinas aguanta un grupo, si cada una falla por su lado."""

from math import comb

PARADA = 0.01       # cada máquina está caída un 1 % del tiempo


# region: sin
def sin_mayoria(maquinas, quitadas=0):
    """Qué parte del tiempo no queda una mayoría en pie. Las quitadas
    están paradas a propósito, y siguen contando para la mayoría."""
    mayoria = maquinas // 2 + 1
    quedan = maquinas - quitadas
    return sum(comb(quedan, en_pie)
               * (1 - PARADA) ** en_pie * PARADA ** (quedan - en_pie)
               for en_pie in range(mayoria))
# endregion


def al_ano(parte):
    minutos = parte * 365 * 24 * 60
    if minutos >= 48 * 60:
        return f"{minutos / 60 / 24:.1f} días".replace(".", ",")
    if minutos >= 90:
        return f"{minutos / 60:.1f} horas".replace(".", ",")
    return f"{minutos:.1f} minutos".replace(".", ",")


print("máquinas  mayoría  pueden caer   sin mayoría al año"
      "   con una en obras")
for n in range(1, 8):
    obras = al_ano(sin_mayoria(n, 1)) if n > 1 else "siempre"
    print(f"{n:8}  {n // 2 + 1:7}  {(n - 1) // 2:11}"
          f"   {al_ano(sin_mayoria(n)):>18}   {obras:>16}")
