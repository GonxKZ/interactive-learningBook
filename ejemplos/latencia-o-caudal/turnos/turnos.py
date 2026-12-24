"""Un núcleo que hace una instrucción por ciclo y cambia de hilo cuando el que tiene espera a la memoria."""

ESPERA = 12


# region: nucleo
def trabaja(hilos, cuentas, ciclos=3000):
    """Cada hilo hace unas cuentas, pide un dato que tarda ESPERA ciclos y vuelve a empezar."""
    listo_en = [0] * hilos
    faltan = [cuentas] * hilos
    ocupado = 0
    cargas = 0
    for ciclo in range(ciclos):
        for h in range(hilos):
            if listo_en[h] <= ciclo:
                ocupado += 1
                faltan[h] -= 1
                if faltan[h] == 0:
                    faltan[h] = cuentas
                    listo_en[h] = ciclo + 1 + ESPERA
                    cargas += 1
                break
    return ocupado / ciclos, cargas
# endregion


if __name__ == "__main__":
    for cuentas in (3, 6):
        print(f"{cuentas} cuentas por dato\nhilos  ocupado  datos")
        for hilos in (1, 2, 3, 4, 5, 6):
            uso, cargas = trabaja(hilos, cuentas)
            print(f"{hilos:5}  {uso:7.0%}  {cargas:5}")
