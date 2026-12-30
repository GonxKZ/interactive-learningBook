"""Tres trabajos que se lanzan cada cierto tiempo, y el pico que hacen."""

# (cada cuántos minutos, cuánto dura, cuántas peticiones por segundo)
TRABAJOS = [(60, 12, 400), (45, 10, 350), (100, 15, 450)]


# region: suma
def carga(minuto):
    return sum(pide for cada, dura, pide in TRABAJOS
               if minuto % cada < dura)
# endregion


def main():
    dia = [carga(minuto) for minuto in range(7 * 24 * 60)]
    media = sum(dia) / len(dia)
    print(f"de media en una semana: {media:.0f} por segundo")
    for cuantas in 400, 800, 1200:
        juntos = sum(c >= cuantas for c in dia)
        print(f"minutos con {cuantas:4} o más: {juntos:5},"
              f" el {100 * juntos / len(dia):.1f} %")
    picos = [m for m in range(1, len(dia))
             if dia[m] == 1200 and dia[m - 1] < 1200]
    print("coinciden los tres:", ", ".join(
        f"día {m // 1440 + 1} a las {m // 60 % 24}:{m % 60:02}"
        for m in picos[:5]))


main()
